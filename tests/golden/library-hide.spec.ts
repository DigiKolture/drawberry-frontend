import { test, expect, Page } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";
import * as cheerio from "cheerio";
import {
  BUNDLE,
  Box,
  DESKTOP_WIDTH,
  Fixture,
  MOBILE_WIDTH,
  canvasDoc,
  compare,
  fontLinks,
  hideLayers,
  load,
  measure,
  tablesDoc,
} from "./harness";

// Hide every layer of every Library item (backlog 09, phase 6).
//
// For each layer of each of the 76 items, hidden both ways ("takes no space" and "keeps
// its space"), at desktop and at the mobile breakpoint:
//   - nothing of the layer is left behind: no element of it still takes room (a link
//     left at 0px around a hidden icon counted the row's gap twice);
//   - "keeps its space" keeps it: the item's boxes don't move or resize;
//   - a group holding text doesn't get narrower when a child goes (a header shrinking to
//     its title, so centring it did nothing);
//   - the email still matches the Canvas, apart from what already didn't match with
//     nothing hidden (the baseline, reported once, separately).
//
// One round hides the n-th layer of every item at once, so 29 rounds cover all 833.
// Boxes are compared relative to their item, so a difference stays with the item it's in.
//
// Fixture: tests/golden/fixtures/library-components.json — every item of the backend's
// src/seeders/components/*.html, run through its converter (HtmlService.destructureHTML),
// as Library sync stores them. Regenerate it when the Library changes.
//
// Slow (a few minutes): run it on its own with `npm run test:library` (Node 20). Its
// reports land in test-results/: library-baseline.txt, library-hide-none.txt and
// library-hide-ghost.txt.

const FIXTURE = path.join(__dirname, "fixtures/library-components.json");
const library: Fixture[] = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
const FONTS = fontLinks(library.map((f) => f.defaultHtml).join(""));

type Mode = "none" | "ghost";
type Bp = "desktop" | "mobile";

interface Item {
  name: string;
  rootId: string;
  ids: Set<string>;
  /** Layer id → the ids it's drawn with. */
  layers: Map<string, string[]>;
  $: cheerio.CheerioAPI;
}

const isButton = (id: string) => /button/i.test(id);

const items: Item[] = library.map((f) => {
  const $ = cheerio.load(f.defaultHtml);
  const rootId = $("[component]").attr("id") || f.json[0].id;
  const ids = new Set<string>(f.json.map((el) => el.id));
  const layers = new Map<string, string[]>();
  for (const el of f.json) {
    if (typeof el.parent === "string" || el.id === rootId) continue;
    const drawn = [el.id, ...(el.children || [])];
    for (const other of f.json)
      if (other.parent === el.id) drawn.push(other.id);
    layers.set(
      el.id,
      [...new Set(drawn)].filter((id) => ids.has(id))
    );
  }
  return { name: f.name, rootId, ids, layers, $ };
});
const itemOf = new Map<string, number>();
items.forEach((item, i) => item.ids.forEach((id) => itemOf.set(id, i)));
const ROUNDS = Math.max(...items.map((item) => item.layers.size));

/** Boxes relative to their item's root, so a change in one item doesn't move the next. */
const rebase = (boxes: Record<string, Box>): Record<string, Box> => {
  const out: Record<string, Box> = {};
  for (const [id, box] of Object.entries(boxes)) {
    const i = itemOf.get(id);
    if (i === undefined) continue;
    const root = boxes[items[i].rootId];
    if (!root) continue;
    out[id] = { ...box, x: box.x - root.x, y: box.y - root.y };
  }
  return out;
};

interface Render {
  canvas: Record<string, Box>;
  tables: Record<string, Box>;
}

/** The Canvas and the compiled email, at desktop and mobile, as the stock check does. */
const render = async (
  page: Page,
  list: Fixture[]
): Promise<Record<Bp, Render>> => {
  await page.setViewportSize({ width: 900, height: 1400 });
  await load(page, canvasDoc("desktop", list));
  await page.addScriptTag({ content: BUNDLE });
  const canvasD = await page.evaluate(measure);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const treeD = await page.evaluate(() =>
    (window as any).__compile.measureCanvas()
  );
  // Every Section hidden (a round that hides each item's background) leaves nothing to
  // measure; the app then skips compiling, and an empty email matches an empty Canvas.
  const bodyD: string = treeD
    ? await page.evaluate(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (tree) => (window as any).__compile.emit(tree),
        treeD
      )
    : "";
  await load(page, canvasDoc("mobile", list));
  await page.addScriptTag({ content: BUNDLE });
  const canvasM = await page.evaluate(measure);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const treeM = await page.evaluate(() =>
    (window as any).__compile.measureCanvas()
  );
  const { body, media } = treeD
    ? await page.evaluate(
        ([d, m]) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const c = (window as any).__compile;
          return {
            body: c.emit(d, m || undefined) as string,
            media: c.collectMediaQuery(d, m || undefined) as string,
          };
        },
        [treeD, treeM]
      )
    : { body: "", media: "" };
  await load(page, tablesDoc(bodyD, "", DESKTOP_WIDTH, FONTS));
  const tablesD = bodyD ? await page.evaluate(measure) : {};
  await page.setViewportSize({ width: 375, height: 1400 });
  await load(page, tablesDoc(body, media, MOBILE_WIDTH, FONTS));
  const tablesM = body ? await page.evaluate(measure) : {};
  return {
    desktop: { canvas: rebase(canvasD), tables: rebase(tablesD) },
    mobile: { canvas: rebase(canvasM), tables: rebase(tablesM) },
  };
};

/** "id: x 1->2, w 3->4" → ["id|x", "id|w"], so a baseline difference matches its round twin. */
const issueKeys = (issue: string): string[] => {
  const id = issue.split(/[ :]/)[0];
  const kinds = issue
    .slice(issue.lastIndexOf(": ") + 2)
    .split(", ")
    .map((part) => part.split(" ")[0]);
  return kinds.map((kind) => `${id}|${kind}`);
};

const near = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) <= 1 &&
  Math.abs(a.y - b.y) <= 1 &&
  Math.abs(a.w - b.w) <= 1 &&
  Math.abs(a.h - b.h) <= 1;

/** A group's stored width on a breakpoint says Fit or Fixed: it sizes to its content on purpose. */
const statesItsWidth = (item: Fixture, id: string, bp: Bp): boolean => {
  const style = item.json.find((el) => el.id === id)?.attributes?.style?.value;
  const at = (key: string): string => {
    const v = style?.[key];
    return String(
      (v && typeof v === "object" ? v[bp] ?? v.desktop : v) ?? ""
    ).trim();
  };
  return (
    !["", "auto", "normal", "stretch"].includes(at("align-self")) ||
    !["", "auto"].includes(at("width")) ||
    at("flex").startsWith("0 0")
  );
};

/** What already differs with nothing hidden; each test works it out once. */
let baseline: Record<Bp, Render> | null = null;
const baselineKeys: Record<Bp, Set<string>> = {
  desktop: new Set(),
  mobile: new Set(),
};
const baselineReport: string[] = [];
const ensureBaseline = async (page: Page): Promise<Record<Bp, Render>> => {
  if (baseline) return baseline;
  baseline = await render(page, library);
  for (const bp of ["desktop", "mobile"] as Bp[]) {
    for (const issue of compare(baseline[bp].canvas, baseline[bp].tables)) {
      issueKeys(issue).forEach((k) => baselineKeys[bp].add(k));
      const i = itemOf.get(issue.split(/[ :]/)[0]);
      baselineReport.push(
        `${bp} ${i === undefined ? "?" : items[i].name}: ${issue}`
      );
    }
  }
  return baseline;
};
const RESULTS = path.join(__dirname, "../../test-results");

test.describe("hide every layer of every Library item", () => {
  test.skip(!process.env.LIBRARY_CHECK, "slow: set LIBRARY_CHECK=1");
  test.setTimeout(600_000);

  test("baseline: what already differs with nothing hidden", async ({
    page,
  }) => {
    await ensureBaseline(page);
    fs.mkdirSync(RESULTS, { recursive: true });
    fs.writeFileSync(
      path.join(RESULTS, "library-baseline.txt"),
      baselineReport.join("\n") + "\n"
    );
    // Recorded, not failed: these aren't caused by hiding. See the file for the list.
    console.log(`baseline: ${baselineReport.length} differences already there`);
  });

  for (const mode of ["none", "ghost"] as Mode[]) {
    test(`hidden so it ${
      mode === "none" ? "takes no space" : "keeps its space"
    }`, async ({ page }) => {
      const base = await ensureBaseline(page);
      const problems: string[] = [];

      for (let round = 0; round < ROUNDS; round++) {
        const hide: Record<string, string> = {};
        const hidden = new Map<number, string>(); // item → layer
        items.forEach((item, i) => {
          const layer = [...item.layers.keys()][round];
          if (layer) {
            hide[layer] = mode;
            hidden.set(i, layer);
          }
        });
        const result = await render(page, hideLayers(library, hide));

        for (const bp of ["desktop", "mobile"] as Bp[]) {
          const { canvas, tables } = result[bp];
          const before = base[bp].canvas;
          hidden.forEach((layer, i) => {
            const item = items[i];
            const drawn = item.layers.get(layer) as string[];
            const where = `${item.name} › ${layer} › ${bp}`;

            if (mode === "none") {
              const left = drawn.filter((id) => canvas[id]);
              if (left.length)
                problems.push(`${where}: still takes room: ${left.join(", ")}`);

              // Groups holding text that's still showing mustn't get narrower.
              const outer =
                drawn
                  .map((id) => item.$(`[id="${id}"]`).first())
                  .find(
                    (n) =>
                      n.length > 0 &&
                      !drawn.includes(n.parent().attr("id") || "")
                  ) || null;
              outer
                ?.parents()
                .toArray()
                .forEach((node) => {
                  const id = item.$(node).attr("id");
                  if (!id || !item.ids.has(id) || isButton(id)) return;
                  if (statesItsWidth(library[i], id, bp)) return;
                  const texts = item
                    .$(node)
                    .find(".text")
                    .toArray()
                    .map((t) => item.$(t).attr("id") || "")
                    .filter((t) => t && !isButton(t) && canvas[t]);
                  if (texts.length === 0) return;
                  if (
                    before[id] &&
                    canvas[id] &&
                    canvas[id].w < before[id].w - 1
                  )
                    problems.push(
                      `${where}: ${id} holds text and shrank ${before[id].w}->${canvas[id].w}px`
                    );
                });
            } else {
              for (const id of item.ids) {
                if (!before[id]) continue;
                if (!canvas[id] || !near(canvas[id], before[id])) {
                  problems.push(
                    `${where}: ${id} moved or resized though the layer keeps its space`
                  );
                  break;
                }
              }
            }

            // The email: the Section itself, if the Canvas shows it…
            const root = canvas[item.rootId];
            if (root && root.w >= 1 && root.h >= 1 && !tables[item.rootId]) {
              problems.push(`${where}: the Section is missing from the email`);
              return;
            }
            // …and only what's new since the baseline, in this item.
            // A layer that keeps its space is invisible with everything inside it.
            const ghosts = new Set<string>();
            if (mode === "ghost")
              for (const id of drawn) {
                ghosts.add(id);
                item.$(`[id="${id}"] [id]`).each((_, node) => {
                  ghosts.add(item.$(node).attr("id") || "");
                });
              }
            // A box with no area (a background 0px tall once its only image is hidden)
            // shows nothing on the Canvas, so the email needn't have it either.
            const mine = (boxes: Record<string, Box>) =>
              Object.fromEntries(
                Object.entries(boxes).filter(
                  ([id, box]) =>
                    itemOf.get(id) === i &&
                    !ghosts.has(id) &&
                    box.w >= 1 &&
                    box.h >= 1
                )
              );
            for (const issue of compare(mine(canvas), mine(tables))) {
              const fresh = issueKeys(issue).filter(
                (k) => !baselineKeys[bp].has(k)
              );
              if (fresh.length)
                problems.push(`${where}: email differs: ${issue}`);
            }
          });
        }
      }

      fs.mkdirSync(RESULTS, { recursive: true });
      fs.writeFileSync(
        path.join(RESULTS, `library-hide-${mode}.txt`),
        problems.join("\n") + "\n"
      );
      expect(problems, problems.slice(0, 40).join("\n")).toEqual([]);
    });
  }
});
