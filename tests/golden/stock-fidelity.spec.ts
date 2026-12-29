import { test, expect } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";
import {
  BUNDLE,
  Box,
  CHROME_MOBILE_WIDTH,
  DESKTOP_WIDTH,
  Fixture,
  MOBILE_WIDTH,
  applyJson,
  canvasDoc,
  compare,
  fontLinks,
  hideLayers,
  load,
  measure,
  tablesDoc,
  wrap,
} from "./harness";

// Stock-component fidelity golden. The synthetic fixtures in desktop-fidelity.spec.ts cover
// layout *patterns*; this suite covers the REAL catalog: eight stock components exactly as a
// project stores them (defaultHtml + per-breakpoint json), rendered the way the Canvas
// renders them, compiled by the real measure+emit, and diffed element-by-element against
// the Canvas render — geometry AND the computed text styles — at desktop and at the mobile
// breakpoint. It exists because the synthetic suite passed while real components failed
// (rows sharing a column grid, sub-pixel wraps, dropped letter-spacing): the catalog uses
// CSS the hand-written fixtures never modelled. Zero mismatches is the bar, both widths.
//
// Fixture: tests/golden/fixtures/stock-components.json — regenerate from a project's stored
// `project-components` (defaultHtml + json) when the catalog changes.
//
// The same checks run on library components pushed as far as the Assistant pushes them:
// parts hidden, rows stacked on mobile, outlines, widths, a photo behind text, an image from
// edge to edge. Their fixture, tests/golden/fixtures/assistant-sections.json, is made with
// the Assistant's own changes (drawberry-backend test/assistant/adapted-sections.test.ts
// keeps it in step).

test.setTimeout(90_000); // three page loads with remote fonts/images per mobile pass

const readFixtures = (file: string): Fixture[] =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", file), "utf8"));

// Fonts set in the json (as the Assistant sets them) as well as in the template.
const fontsOf = (list: Fixture[]): string =>
  fontLinks(
    list.map((f) => applyJson(f.defaultHtml, f.json, "desktop")).join("")
  );

const STOCK = readFixtures("stock-components.json");
const SUITES = [
  { label: "stock components", fixtures: STOCK },
  {
    label: "components the Assistant adapts",
    fixtures: readFixtures("assistant-sections.json"),
  },
];

for (const { label, fixtures } of SUITES) {
  const FONTS = fontsOf(fixtures);

  test(`${label}: the desktop compile matches the Canvas`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 1400 });
    await load(page, canvasDoc("desktop", fixtures));
    await page.addScriptTag({ content: BUNDLE });
    const canvas = await page.evaluate(measure);
    const body: string = await page.evaluate(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const c = (window as any).__compile;
      return c.emit(c.measureCanvas());
    });
    await load(page, tablesDoc(body, "", DESKTOP_WIDTH, FONTS));
    const tables = await page.evaluate(measure);
    const issues = compare(canvas, tables);
    expect(issues, `desktop mismatches:\n${issues.join("\n")}`).toEqual([]);
  });

  test(`${label}: the mobile compile matches the Canvas at the mobile breakpoint`, async ({
    page,
  }) => {
    // Desktop tree, exactly as compile.ts measures it first…
    await page.setViewportSize({ width: 900, height: 1400 });
    await load(page, canvasDoc("desktop", fixtures));
    await page.addScriptTag({ content: BUNDLE });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const desktopTree = await page.evaluate(() =>
      (window as any).__compile.measureCanvas()
    );
    // …then the Canvas re-rendered at the mobile breakpoint (json mobile values, 367px).
    await load(page, canvasDoc("mobile", fixtures));
    await page.addScriptTag({ content: BUNDLE });
    const canvasMobile = await page.evaluate(measure);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mobileTree = await page.evaluate(() =>
      (window as any).__compile.measureCanvas()
    );
    const { body, media } = await page.evaluate(
      ([d, m]) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const c = (window as any).__compile;
        return {
          body: c.emit(d, m) as string,
          media: c.collectMediaQuery(d, m) as string,
        };
      },
      [desktopTree, mobileTree]
    );
    // A phone-width viewport so the email's own @media selects the mobile copy.
    await page.setViewportSize({ width: 375, height: 1400 });
    await load(page, tablesDoc(body, media, MOBILE_WIDTH, FONTS));
    const tables = await page.evaluate(measure);
    const issues = compare(canvasMobile, tables);
    expect(issues, `mobile mismatches:\n${issues.join("\n")}`).toEqual([]);
  });

  test(`${label}: the mobile copy survives the chrome's narrower width without wrapping`, async ({
    page,
  }) => {
    // The chrome's gutters give the mobile copy 355px on a 375px phone, not the 367px it was
    // measured at (and phones go down to 320). A squeezed row shrinks every cell a few percent;
    // nothing that was ONE line on the Canvas may wrap for that (buttons, labels, titles).
    // Height is the tell: an extra line doubles it. Paragraphs may reflow; they aren't checked.
    await page.setViewportSize({ width: 900, height: 1400 });
    await load(page, canvasDoc("desktop", fixtures));
    await page.addScriptTag({ content: BUNDLE });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const desktopTree = await page.evaluate(() =>
      (window as any).__compile.measureCanvas()
    );
    await load(page, canvasDoc("mobile", fixtures));
    await page.addScriptTag({ content: BUNDLE });
    const canvasMobile = await page.evaluate(measure);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mobileTree = await page.evaluate(() =>
      (window as any).__compile.measureCanvas()
    );
    const { body, media } = await page.evaluate(
      ([d, m]) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const c = (window as any).__compile;
        return {
          body: c.emit(d, m) as string,
          media: c.collectMediaQuery(d, m) as string,
        };
      },
      [desktopTree, mobileTree]
    );
    // Three phone classes: a 375 iPhone, a 360 Android, a 320 iPhone SE — each minus the
    // chrome's 20px of gutters. If the mobile copy survives 300px it survives everything above.
    for (const [phone, width] of [
      [375, CHROME_MOBILE_WIDTH],
      [360, 340],
      [320, 300],
    ] as const) {
      await page.setViewportSize({ width: phone, height: 1400 });
      await load(page, tablesDoc(body, media, width, FONTS));
      const tables = await page.evaluate(measure);
      const broken: string[] = [];
      for (const [id, c] of Object.entries(canvasMobile)) {
        const t = tables[id];
        if (!t) continue;
        // An image must shrink proportionally, never warp: with only a height attribute a
        // squeezed logo kept its 40px height and collapsed to a sliver.
        if (c.tag === "IMG" && c.w > 0 && c.h > 0) {
          const ratio = c.h / c.w;
          const got = t.w > 0 ? t.h / t.w : Infinity;
          if (t.w === 0 || Math.abs(got - ratio) > ratio * 0.05) {
            broken.push(`${id}: image ${c.w}x${c.h} -> ${t.w}x${t.h}`);
          }
          continue;
        }
        // A button's Canvas node is a wrapper (not a leaf) while its emitted <a> is a leaf, so
        // accept either side as the text carrier; a single Canvas line is height <= line-height.
        const text = c.text || t.text;
        if (!text) continue;
        const lineHeight = parseFloat(c.lh);
        const singleLine = !Number.isNaN(lineHeight) && c.h <= lineHeight + 4;
        if (singleLine && t.h > c.h + 4) {
          broken.push(`${id} "${text}": h ${c.h}->${t.h}`);
        }
      }
      expect(
        broken,
        `broken when squeezed to ${width}px (a ${phone}px phone):\n${broken.join(
          "\n"
        )}`
      ).toEqual([]);
    }
  });
}

// Hidden items (backlog 09). A hidden layer hides every element it's drawn with (a social
// icon's link with its image), as the Canvas does. The email must then match the Canvas:
// no empty cell or doubled gap where an icon was, the row still centred, and an item that
// keeps its space still holding it.
const HIDDEN = hideLayers(STOCK, {
  header2_socialIcon2Image: "none", // the middle icon of three
  footer5_socialIcon4Image: "none", // the last icon
  footer5_socialIcon1Image: "none", // and the first
  feature4_bodyText: "none", // the paragraph under a title
  cta2_bodyText: "ghost", // keeps its space
});
const HIDDEN_FONTS = fontsOf(STOCK);

test("hidden items: the compile matches the Canvas on desktop and mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 1400 });
  await load(page, canvasDoc("desktop", HIDDEN));
  await page.addScriptTag({ content: BUNDLE });
  const canvas = await page.evaluate(measure);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const desktopTree = await page.evaluate(() =>
    (window as any).__compile.measureCanvas()
  );
  // The hidden icons left nothing in their row on the Canvas: the remaining icons sit one
  // gap apart, and an icon hidden with its link takes no room.
  expect(canvas.header2_socialIcon2Link).toBeUndefined();
  expect(canvas.footer5_socialIcon1ImageLink).toBeUndefined();
  expect(canvas.footer5_socialIcon4ImageLink).toBeUndefined();
  const gap = (a: string, b: string) =>
    canvas[b].x - (canvas[a].x + canvas[a].w);
  const header2Gap = gap("header2_socialIcon1Link", "header2_socialIcon3Link");
  expect(header2Gap).toBeLessThan(40); // one gap, not two plus an empty slot

  const desktopBody: string = await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = (window as any).__compile;
    return c.emit(c.measureCanvas());
  });
  for (const id of [
    "header2_socialIcon2Image",
    "footer5_socialIcon1Image",
    "footer5_socialIcon4Image",
    "feature4_bodyText",
  ]) {
    expect(desktopBody, `${id} is hidden`).not.toContain(`id="${id}"`);
  }
  await load(page, tablesDoc(desktopBody, "", DESKTOP_WIDTH, HIDDEN_FONTS));
  const tables = await page.evaluate(measure);
  // An element that keeps its space is invisible in the email too, so it isn't measured
  // there; what matters is that everything after it stays where the Canvas has it.
  const visibleOnly = (boxes: Record<string, Box>) =>
    Object.fromEntries(
      Object.entries(boxes).filter(([id]) => id !== "cta2_bodyText")
    );
  const issues = compare(visibleOnly(canvas), tables);
  expect(issues, `desktop mismatches:\n${issues.join("\n")}`).toEqual([]);

  await load(page, canvasDoc("mobile", HIDDEN));
  await page.addScriptTag({ content: BUNDLE });
  const canvasMobile = await page.evaluate(measure);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mobileTree = await page.evaluate(() =>
    (window as any).__compile.measureCanvas()
  );
  const { body, media } = await page.evaluate(
    ([d, m]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const c = (window as any).__compile;
      return {
        body: c.emit(d, m) as string,
        media: c.collectMediaQuery(d, m) as string,
      };
    },
    [desktopTree, mobileTree]
  );
  await page.setViewportSize({ width: 375, height: 1400 });
  await load(page, tablesDoc(body, media, MOBILE_WIDTH, HIDDEN_FONTS));
  const mobileTables = await page.evaluate(measure);
  const mobileIssues = compare(visibleOnly(canvasMobile), mobileTables);
  expect(
    mobileIssues,
    `mobile mismatches:\n${mobileIssues.join("\n")}`
  ).toEqual([]);
});
