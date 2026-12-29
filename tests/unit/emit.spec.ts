import * as cheerio from "cheerio";
import {
  emit,
  collectColorOverrides,
  collectMediaQuery,
} from "@/composables/canvas/compile/emit";
import {
  MeasuredNode,
  MeasuredRole,
  MeasuredTree,
} from "@/composables/canvas/compile/measured-tree";

// Synthetic MeasuredTree fixtures — no browser needed. The emitter is a pure function of
// measured geometry, so we hand it the numbers a real measurement pass would produce and
// assert the emitted tables reproduce them (widths, alignment, gaps). This is Seam 1.

let autoId = 0;
const node = (
  role: MeasuredRole,
  rect: [number, number, number, number],
  extra: Partial<MeasuredNode> = {}
): MeasuredNode => ({
  id: extra.id ?? `n${autoId++}`,
  role,
  rect: { x: rect[0], y: rect[1], width: rect[2], height: rect[3] },
  styles: extra.styles ?? {},
  children: extra.children ?? [],
  ...extra,
});

const tree = (contentWidth: number, root: MeasuredNode): MeasuredTree => ({
  contentWidth,
  root,
});

// The emitter returns body content (nested tables), not a full document — chrome wraps it
// separately. cheerio parses the fragment fine.
const load = (html: string) => cheerio.load(html);

describe("emit(MeasuredTree)", () => {
  describe("text with line breaks", () => {
    // Text the Assistant (or a user) writes on two lines carries a <br> on the Canvas;
    // measure reads it as a newline.
    const t = tree(
      600,
      node("root", [0, 0, 600, 80], {
        id: "root",
        children: [
          node("text", [0, 0, 600, 64], {
            id: "heading",
            text: "Roasted on Tuesday,\nat your door & by Friday",
          }),
          node("button", [200, 70, 200, 44], {
            id: "cta",
            text: "Shop\nnow",
            href: "https://example.com",
            styles: { backgroundColor: "rgb(92, 153, 25)" },
          }),
        ],
      })
    );

    it("keeps each line break as a <br>, with the text escaped", () => {
      const $ = load(emit(t));
      expect($("#heading").html()).toContain(
        "Roasted on Tuesday,<br>at your door &amp; by Friday"
      );
      expect($.html()).toContain("Shop<br>now");
    });
  });

  describe("single-column stack", () => {
    // Two text blocks stacked vertically inside a 600px root.
    const t = tree(
      600,
      node("root", [0, 0, 600, 200], {
        id: "root",
        children: [
          node("text", [0, 0, 600, 40], {
            id: "title",
            text: "What's New?",
            styles: { fontSize: "32px", color: "rgb(17, 17, 17)" },
          }),
          node("text", [0, 60, 600, 24], {
            id: "subtitle",
            text: "Weekly Digest",
            styles: { fontSize: "16px" },
          }),
        ],
      })
    );

    it("emits both text blocks as rows in document order", () => {
      const $ = load(emit(t));
      expect($("#title").length).toBe(1);
      expect($("#subtitle").length).toBe(1);
      expect($("#title").text()).toContain("What's New?");
      expect($("#subtitle").text()).toContain("Weekly Digest");
    });

    it("caps the outer table at the measured content width but stays fluid", () => {
      const $ = load(emit(t));
      const table = $("table").first();
      // width:100% + max-width:{measured} — holds the desktop width, shrinks on narrow.
      expect(table.attr("width")).toBe("100%");
      expect(table.attr("style") || "").toContain("max-width: 600px");
    });

    it("emits a vertical gap spacer between stacked rows", () => {
      const $ = load(emit(t));
      // 60px top of subtitle - 40px bottom of title = 20px gap
      const spacerHeights = $("td[height]")
        .toArray()
        .map((el) => $(el).attr("height"));
      expect(spacerHeights).toContain("20");
    });

    it("lets text cells auto-height (no baked height on the text cell)", () => {
      const $ = load(emit(t));
      const style = $("#title").attr("style") || "";
      expect(style).not.toMatch(/height\s*:/);
    });
  });

  describe("multi-column row", () => {
    // Two 290px columns side-by-side with a 20px gap inside a 600px root.
    const t = tree(
      600,
      node("root", [0, 0, 600, 120], {
        id: "root",
        children: [
          node("container", [0, 0, 290, 120], {
            id: "colA",
            children: [node("text", [0, 0, 290, 40], { id: "a", text: "A" })],
          }),
          node("container", [310, 0, 290, 120], {
            id: "colB",
            children: [node("text", [310, 0, 290, 40], { id: "b", text: "B" })],
          }),
        ],
      })
    );

    it("places the two columns in a single row (side by side, not stacked)", () => {
      const $ = load(emit(t));
      const row = $("tr").filter((_, el) => $(el).find("#colA").length > 0);
      expect(row.find("#colB").length).toBe(1);
    });

    it("bakes each column's measured width", () => {
      const $ = load(emit(t));
      expect($("#colA").closest("td").attr("width")).toBe("290");
      expect($("#colB").closest("td").attr("width")).toBe("290");
    });

    it("emits a horizontal gap spacer between the columns", () => {
      const $ = load(emit(t));
      const widths = $("td[width]")
        .toArray()
        .map((el) => $(el).attr("width"));
      expect(widths).toContain("20");
    });
  });

  describe("a row that wraps", () => {
    // flex-wrap with a 160px gap: two items share the first line, the third flows onto a
    // second line 160px below (as Feature 2's items do with Wrap on).
    const item = (id: string, x: number, y: number) =>
      node("container", [x, y, 180, 188], {
        id,
        children: [
          node("text", [x, y, 180, 40], { id: `${id}Text`, text: id }),
        ],
      });
    const t = tree(
      520,
      node("root", [0, 0, 520, 536], {
        id: "root",
        children: [
          item("itemA", 0, 0),
          item("itemB", 340, 0),
          item("itemC", 0, 348),
        ],
      })
    );
    const rowOf = ($: cheerio.CheerioAPI, id: string) =>
      $("tr")
        .filter((_, el) => $(el).children("td").find(`#${id}`).length > 0)
        .first();

    it("keeps the items on each line side by side", () => {
      const $ = load(emit(t));
      expect(rowOf($, "itemA").find("#itemB").length).toBe(1);
    });

    it("puts the wrapped item on its own line below, with the gap above it", () => {
      const $ = load(emit(t));
      const first = rowOf($, "itemA");
      expect(first.find("#itemC").length).toBe(0);
      const html = $.html();
      expect(html.indexOf('id="itemC"')).toBeGreaterThan(
        html.indexOf('id="itemB"')
      );
      const widths = $("td[width]")
        .toArray()
        .map((el) => $(el).attr("width"));
      expect(widths).toContain("160");
      const heights = $("td[height]")
        .toArray()
        .map((el) => $(el).attr("height"));
      expect(heights).toContain("160");
    });
  });

  describe("position from measured x-offset (lone narrow child)", () => {
    // A lone child narrower than its parent is placed by spacer cells that reproduce its
    // measured x, and its measured width is pinned on its cell — so it lands where the
    // Canvas put it, and a block text leaf wraps where the Canvas wrapped it instead of
    // spreading to the container's full width.
    const cellsOf = ($: ReturnType<typeof load>, id: string) =>
      $(`#${id}`)
        .closest("tr")
        .children("td")
        .toArray()
        .map((el) => ({
          width: $(el).attr("width"),
          holds: $(el).find(`#${id}`).length > 0,
        }));

    // A 200px button inside a 600px root, at a given measured x.
    const button = (x: number) =>
      tree(
        600,
        node("root", [0, 0, 600, 60], {
          id: "root",
          children: [
            node("button", [x, 0, 200, 44], {
              id: "cta",
              text: "Shop now",
              href: "https://example.com",
              styles: {
                backgroundColor: "rgb(0, 122, 255)",
                borderRadius: "6px",
              },
            }),
          ],
        })
      );

    it("centers a button whose measured x-offset is centered (200 | 200 | 200)", () => {
      const cells = cellsOf(load(emit(button(200))), "cta");
      expect(cells.map((c) => c.width)).toEqual(["200", "200", "200"]);
      expect(cells[1].holds).toBe(true);
    });

    it("left-aligns a button pinned to the left edge (no leading spacer)", () => {
      const cells = cellsOf(load(emit(button(0))), "cta");
      expect(cells.map((c) => c.width)).toEqual(["200", "400"]);
      expect(cells[0].holds).toBe(true);
    });

    it("right-aligns a button pushed to the right edge (no trailing spacer)", () => {
      const cells = cellsOf(load(emit(button(400))), "cta");
      expect(cells.map((c) => c.width)).toEqual(["400", "200"]);
      expect(cells[1].holds).toBe(true);
    });

    it("pins an inset paragraph to its measured width so it wraps like the Canvas", () => {
      // The reported defect: a centered description narrower than its card (x 60, w 480
      // in a 600 root) was emitted alignment-only, so the block text filled all 600px and
      // wrapped later than the Canvas did.
      const t = tree(
        600,
        node("root", [0, 0, 600, 80], {
          id: "root",
          children: [
            node("text", [60, 0, 480, 48], {
              id: "desc",
              text: "Listen to the soundtrack",
              styles: { textAlign: "center" },
            }),
          ],
        })
      );
      const cells = cellsOf(load(emit(t)), "desc");
      expect(cells.map((c) => c.width)).toEqual(["60", "480", "60"]);
      expect(cells[1].holds).toBe(true);
    });

    it("leaves a full-width child unpinned so it fills its cell", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 40], {
          id: "root",
          children: [node("text", [0, 0, 600, 40], { id: "p", text: "Full" })],
        })
      );
      const cells = cellsOf(load(emit(t)), "p");
      expect(cells.map((c) => c.width)).toEqual([undefined]);
    });

    it("emits a text element's own measured padding inside its pinned cell", () => {
      // The rect is border-box, so padding emitted inside the pinned cell keeps the text
      // content wrapping at exactly the Canvas width.
      const t = tree(
        600,
        node("root", [0, 0, 600, 80], {
          id: "root",
          children: [
            node("text", [60, 0, 480, 48], {
              id: "desc",
              text: "Hi",
              styles: { paddingLeft: "16px", paddingRight: "16px" },
            }),
          ],
        })
      );
      const style = load(emit(t))("#desc").attr("style") || "";
      expect(style).toContain("padding-left: 16px");
      expect(style).toContain("padding-right: 16px");
    });
  });

  describe("leaves", () => {
    it("emits an image with its measured width, height and src", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 100], {
          id: "root",
          children: [
            node("image", [0, 0, 120, 80], {
              id: "logo",
              src: "https://example.com/logo.png",
              alt: "Logo",
            }),
          ],
        })
      );
      const $ = load(emit(t));
      const img = $("img#logo");
      expect(img.attr("src")).toBe("https://example.com/logo.png");
      expect(img.attr("width")).toBe("120");
      expect(img.attr("height")).toBe("80");
      expect(img.attr("alt")).toBe("Logo");
    });

    it("emits a button as an anchor carrying its href and measured colours", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 60], {
          id: "root",
          children: [
            node("button", [200, 0, 200, 44], {
              id: "cta",
              text: "Shop now",
              href: "https://example.com",
              styles: {
                backgroundColor: "rgb(0, 122, 255)",
                color: "rgb(255, 255, 255)",
                borderRadius: "6px",
              },
            }),
          ],
        })
      );
      const $ = load(emit(t));
      const a = $("a#cta");
      expect(a.attr("href")).toBe("https://example.com");
      expect(a.text()).toContain("Shop now");
      const style = a.attr("style") || "";
      expect(style).toContain("background-color: rgb(0, 122, 255)");
      expect(style).toContain("border-radius: 6px");
    });

    it("bakes font styles onto a text leaf", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 40], {
          id: "root",
          children: [
            node("text", [0, 0, 600, 40], {
              id: "title",
              text: "Hello",
              styles: {
                fontSize: "32px",
                fontWeight: "700",
                color: "rgb(17, 17, 17)",
                fontFamily: "DM Sans, sans-serif",
              },
            }),
          ],
        })
      );
      const style = load(emit(t))("#title").attr("style") || "";
      expect(style).toContain("font-size: 32px");
      expect(style).toContain("font-weight: 700");
      expect(style).toContain("color: rgb(17, 17, 17)");
    });

    it("keeps a quoted font-family from breaking the style attribute", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 40], {
          id: "root",
          children: [
            node("text", [0, 0, 600, 40], {
              id: "title",
              text: "Hi",
              // getComputedStyle returns font-family with double quotes.
              styles: { fontFamily: '"DM Sans", Helvetica, Arial, sans-serif' },
            }),
          ],
        })
      );
      const html = emit(t);
      // The raw output must not carry a double quote that would terminate style="...".
      expect(html).not.toContain('"DM Sans"');
      // cheerio parses the attribute intact, and it still names the font.
      const style = load(html)("#title").attr("style") || "";
      expect(style).toContain("font-family: 'DM Sans', Helvetica");
    });

    it("emits a bare visual box with its measured height and background", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 40], {
          id: "root",
          children: [
            node("box", [0, 0, 600, 12], {
              id: "divider",
              styles: { backgroundColor: "rgb(230, 230, 230)" },
            }),
          ],
        })
      );
      const style = load(emit(t))("#divider").attr("style") || "";
      expect(style).toContain("height: 12px");
      expect(style).toContain("background-color: rgb(230, 230, 230)");
    });

    it("keeps a bare link leaf as an anchor with its href", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 20], {
          id: "root",
          children: [
            node("text", [0, 0, 600, 20], {
              id: "unsub",
              text: "Unsubscribe",
              href: "https://example.com/unsub",
              styles: { fontSize: "12px" },
            }),
          ],
        })
      );
      const $ = load(emit(t));
      expect($("a#unsub").attr("href")).toBe("https://example.com/unsub");
      expect($("div#unsub").length).toBe(0);
      // Links underline by default; with no measured decoration we reassert "none".
      expect($("a#unsub").attr("style")).toContain("text-decoration: none");
    });

    it("reproduces a link's measured text-decoration (no unwanted underline)", () => {
      const noUnderline = tree(
        600,
        node("root", [0, 0, 600, 20], {
          id: "root",
          children: [
            node("text", [0, 0, 600, 20], {
              id: "link",
              text: "Read",
              href: "https://example.com",
              styles: { textDecoration: "none" },
            }),
          ],
        })
      );
      expect(load(emit(noUnderline))("#link").attr("style")).toContain(
        "text-decoration: none"
      );

      const underlined = tree(
        600,
        node("root", [0, 0, 600, 20], {
          id: "root",
          children: [
            node("text", [0, 0, 600, 20], {
              id: "link",
              text: "Read",
              href: "https://example.com",
              styles: { textDecoration: "underline" },
            }),
          ],
        })
      );
      // A design that intentionally underlines is preserved.
      expect(load(emit(underlined))("#link").attr("style")).toContain(
        "text-decoration: underline"
      );
    });
  });

  describe("bulletproof VML buttons", () => {
    const btn = tree(
      600,
      node("root", [0, 0, 600, 60], {
        id: "root",
        children: [
          node("button", [200, 0, 200, 44], {
            id: "cta",
            text: "Shop now",
            href: "https://example.com",
            styles: {
              backgroundColor: "rgb(0, 122, 255)",
              color: "rgb(255, 255, 255)",
              borderRadius: "8px",
              fontSize: "16px",
              fontWeight: "700",
            },
          }),
        ],
      })
    );

    it("emits an Outlook VML rounded-rect from the measured dimensions", () => {
      const html = emit(btn);
      expect(html).toContain("<!--[if mso]>");
      expect(html).toContain("v:roundrect");
      expect(html).toContain("<w:anchorlock/>");
      expect(html).toContain('href="https://example.com"');
      expect(html).toContain("width:200px");
      expect(html).toContain("height:44px");
      // radius 8 / height 44 ≈ 18%
      expect(html).toContain('arcsize="18%"');
      // VML needs hex (rgb() falls back to black in Outlook): rgb(0,122,255) → #007aff.
      expect(html).toContain('fillcolor="#007aff"');
      expect(html).not.toContain('fillcolor="rgb');
    });

    it("emits a non-Outlook <a> fallback carrying the same href and colours", () => {
      const $ = load(emit(btn));
      const a = $("a#cta");
      expect(a.attr("href")).toBe("https://example.com");
      expect(a.text()).toContain("Shop now");
      const style = a.attr("style") || "";
      expect(style).toContain("background-color: rgb(0, 122, 255)");
      expect(style).toContain("border-radius: 8px");
    });
  });

  describe("force light (ADR-0006)", () => {
    const whiteOnBlack = tree(
      600,
      node("root", [0, 0, 600, 100], {
        id: "root",
        styles: { backgroundColor: "#000000" },
        children: [
          node("text", [0, 0, 600, 40], {
            id: "title",
            text: "Hi",
            styles: { color: "#FFFFFF" },
          }),
          node("button", [0, 50, 200, 44], {
            id: "cta",
            text: "Go",
            href: "https://example.com",
            styles: { backgroundColor: "#000000", color: "#FFFFFF" },
          }),
        ],
      })
    );

    it("bakes off-white / off-black instead of pure #FFFFFF / #000000", () => {
      const html = emit(whiteOnBlack);
      expect(html).toContain("#fffffe");
      expect(html).toContain("#010101");
      expect(html).not.toMatch(/#ffffff/i);
      expect(html).not.toMatch(/#000000/i);
    });

    it("never emits a prefers-color-scheme: dark rule", () => {
      expect(emit(whiteOnBlack)).not.toContain("prefers-color-scheme");
    });

    it("collects Outlook [data-ogsc]/[data-ogsb] reassertions for placed colours", () => {
      const css = collectColorOverrides(whiteOnBlack);
      expect(css).toContain("#title[data-ogsc] { color: #fffffe !important; }");
      expect(css).toContain(
        "#root[data-ogsb] { background-color: #010101 !important; }"
      );
    });

    it("emits no overrides for a design that places no colours", () => {
      const plain = tree(
        600,
        node("root", [0, 0, 600, 40], {
          id: "root",
          children: [node("text", [0, 0, 600, 40], { id: "t", text: "x" })],
        })
      );
      expect(collectColorOverrides(plain)).toBe("");
    });
  });

  describe("responsive: one copy + measured mobile overrides", () => {
    // A section ("hdr") with two 290px columns side by side on desktop. Given a mobile tree,
    // the desktop tables are emitted once, plus id-keyed @media rules for whatever the mobile
    // measurement differs in — a stack (mobileStacked) or new widths (mobileSideBySide) —
    // never inferred from desktop. Only a structure no rule can express (mobileReordered)
    // gets a second, mobile copy of the section.
    const desktop = tree(
      600,
      node("root", [0, 0, 600, 120], {
        id: "root",
        children: [
          node("container", [0, 0, 600, 120], {
            id: "hdr",
            children: [
              node("container", [0, 0, 290, 120], {
                id: "colA",
                children: [
                  node("text", [0, 0, 290, 40], { id: "a", text: "A" }),
                ],
              }),
              node("container", [310, 0, 290, 120], {
                id: "colB",
                children: [
                  node("text", [310, 0, 290, 40], { id: "b", text: "B" }),
                ],
              }),
            ],
          }),
        ],
      })
    );
    // The same section measured at the mobile breakpoint, three ways.
    const mobileWith = (
      colA: [number, number, number, number],
      colB: [number, number, number, number],
      order: "AB" | "BA" = "AB"
    ) => {
      const a = node("container", [colA[0], colA[1], colA[2], 120], {
        id: "colA",
        children: [
          node("text", [colA[0], colA[1], colA[2], 40], { id: "a", text: "A" }),
        ],
      });
      const b = node("container", [colB[0], colB[1], colB[2], 120], {
        id: "colB",
        children: [
          node("text", [colB[0], colB[1], colB[2], 40], { id: "b", text: "B" }),
        ],
      });
      return tree(
        375,
        node("root", [0, 0, 375, 240], {
          id: "root",
          children: [
            node("container", [0, 0, 375, 240], {
              id: "hdr",
              children: order === "AB" ? [a, b] : [b, a],
            }),
          ],
        })
      );
    };
    // Columns stack, each full width, in the same order.
    const mobileStacked = mobileWith([0, 0, 375, 120], [0, 120, 375, 120]);
    // Columns stay side by side, narrower (185px) with a 5px gap.
    const mobileSideBySide = mobileWith([0, 0, 185, 120], [190, 0, 185, 120]);
    // Columns stack but colB comes FIRST: a reading order no rule can produce.
    const mobileReordered = mobileWith(
      [0, 120, 375, 120],
      [0, 0, 375, 120],
      "BA"
    );

    it("a row that stacks on mobile is emitted ONCE, with rules that stack its cells", () => {
      const body = emit(desktop, mobileStacked);
      const css = collectMediaQuery(desktop, mobileStacked);
      // No second copy of the section…
      expect(body).not.toContain("pc-d");
      expect(body).not.toContain("pc-m");
      // …the desktop cells keep their measured widths…
      expect(load(body)("#colA").closest("td").attr("width")).toBe("290");
      // …and the rules turn them into full-width blocks on mobile (one per column).
      expect(css).toMatch(/@media[^{]*max-width:\s*599px/);
      expect((css.match(/display:block!important/g) || []).length).toBe(2);
      expect(css).not.toContain(".pc-d");
    });

    it("a row that stays side-by-side gets width rules instead of a second copy", () => {
      // The mobile Canvas differs even without restacking (185px columns instead of 290 —
      // in real components also font sizes, paddings, image sizes): the measurement becomes
      // a rule per cell, not a copy of the section.
      const body = emit(desktop, mobileSideBySide);
      const css = collectMediaQuery(desktop, mobileSideBySide);
      expect(body).not.toContain("pc-m");
      // One width rule per column cell (anchored: `max-width` on the column tables is a
      // separate, expected rule)…
      expect((css.match(/[{;]width:185px!important/g) || []).length).toBe(2);
      // …and each column's own table is capped at its mobile width.
      expect((css.match(/max-width:185px!important/g) || []).length).toBe(2);
    });

    it("a row whose members reorder on mobile falls back to two layouts", () => {
      const $ = load(emit(desktop, mobileReordered));
      const css = collectMediaQuery(desktop, mobileReordered);
      expect($("div.pc-d").length).toBe(1);
      expect($("div.pc-m").length).toBe(1);
      // The mobile copy is the measured mobile layout (colB first), hidden by default and
      // from Outlook; the block carries the toggle that swaps the copies.
      const mStyle = $("div.pc-m").attr("style") || "";
      expect(mStyle).toContain("display: none");
      expect(mStyle).toContain("mso-hide: all");
      expect(css).toContain(".pc-d { display: none !important; }");
      expect(css).toContain(".pc-m { display: block !important; }");
    });

    it("with no mobile tree, output is the plain desktop layout (backward compatible)", () => {
      expect(emit(desktop)).toBe(emit(desktop, undefined));
      expect(emit(desktop)).not.toContain("pc-d");
    });

    it("emits no @media without a mobile render, or when mobile matches desktop", () => {
      expect(collectMediaQuery(desktop, undefined)).toBe("");
      const empty = tree(375, node("root", [0, 0, 375, 0], { id: "root" }));
      expect(collectMediaQuery(desktop, empty)).toBe("");
      // Identical measurements: nothing differs, so nothing to say.
      expect(collectMediaQuery(desktop, desktop)).toBe("");
    });
  });

  describe("borders and linked wrappers", () => {
    // An outlined "See more" pill: an <a> with a 1px border and no fill, wrapping a label
    // and an icon. It's a container (children, no solid background), so it must keep its
    // measured border AND stay clickable — both were dropped.
    const pill = tree(
      600,
      node("root", [0, 0, 600, 60], {
        id: "root",
        children: [
          node("container", [428, 12, 112, 30], {
            id: "seeMore",
            href: "http://example.com",
            styles: {
              borderRadius: "16px",
              borderTop: "1px solid rgb(74, 75, 77)",
              borderRight: "1px solid rgb(74, 75, 77)",
              borderBottom: "1px solid rgb(74, 75, 77)",
              borderLeft: "1px solid rgb(74, 75, 77)",
            },
            children: [
              node("text", [441, 20, 62, 14], {
                id: "label",
                text: "See more",
              }),
            ],
          }),
        ],
      })
    );

    it("emits a container's uniform measured border as one `border`", () => {
      const style = load(emit(pill))("#seeMore").attr("style") || "";
      expect(style).toContain("border: 1px solid rgb(74, 75, 77)");
      expect(style).toContain("border-radius: 16px");
    });

    it("uses separate borders on a rounded wrapper, since collapsed tables ignore border-radius", () => {
      // The pill's corners rendered square: `border-collapse: collapse` discards the
      // radius. Zero border-spacing keeps the layout identical to a collapsed table.
      const style = load(emit(pill))("#seeMore").attr("style") || "";
      expect(style).toContain("border-collapse: separate");
      expect(style).toContain("border-spacing: 0");
      // Plain containers keep collapsing (the compact, Outlook-safe default).
      const plain = tree(
        600,
        node("root", [0, 0, 600, 40], {
          id: "root",
          children: [
            node("container", [0, 0, 600, 40], {
              id: "box",
              children: [node("text", [0, 0, 600, 40], { id: "t", text: "x" })],
            }),
          ],
        })
      );
      expect(load(emit(plain))("#box").attr("style") || "").toContain(
        "border-collapse: collapse"
      );
    });

    it("measures its spacers from inside the border, so the pill keeps its size", () => {
      // The rect is border-box, and the table draws the border itself. Counting the border
      // in the spacers too made the pill 2px taller and wider than the Canvas: label at
      // 8px from the top edge is 1px border + 7px padding, so the spacer is 7, not 8.
      const $ = load(emit(pill));
      const rows = $("#seeMore > tbody > tr");
      expect(rows.first().find("td").attr("height")).toBe("7");
      expect(rows.last().find("td").attr("height")).toBe("7");
      const cells = $("#seeMore table")
        .first()
        .find("tr")
        .first()
        .children("td");
      const widths = cells.toArray().map((td) => Number($(td).attr("width")));
      expect(widths[0]).toBe(12);
      expect(widths.reduce((a, b) => a + b, 0)).toBe(110);
    });

    it("wraps a linked container's table in its link so it stays clickable", () => {
      const $ = load(emit(pill));
      const link = $("#seeMore").closest("a");
      expect(link.attr("href")).toBe("http://example.com");
      expect(link.attr("style") || "").toContain("display: block");
    });

    it("gives a bordered button its border and a matching VML stroke", () => {
      const html = emit(
        tree(
          600,
          node("root", [0, 0, 600, 60], {
            id: "root",
            children: [
              node("button", [223, 0, 154, 50], {
                id: "cta",
                text: "Secure you data",
                href: "https://example.com",
                styles: {
                  backgroundColor: "rgb(92, 153, 25)",
                  borderTop: "2px solid rgb(255, 255, 255)",
                  borderRight: "2px solid rgb(255, 255, 255)",
                  borderBottom: "2px solid rgb(255, 255, 255)",
                  borderLeft: "2px solid rgb(255, 255, 255)",
                },
              }),
            ],
          })
        )
      );
      // The <a> fallback carries the (force-lit) border…
      expect(load(html)("#cta").attr("style") || "").toContain(
        "border: 2px solid #fffffe"
      );
      // …and Outlook's roundrect strokes it in the same colour and weight.
      expect(html).toContain('strokecolor="#fffffe" strokeweight="2px"');
    });

    it("keeps an unbordered button's stroke invisible (matches the fill)", () => {
      const html = emit(
        tree(
          600,
          node("root", [0, 0, 600, 60], {
            id: "root",
            children: [
              node("button", [223, 0, 154, 50], {
                id: "cta",
                text: "Go",
                href: "https://example.com",
                styles: { backgroundColor: "rgb(0, 122, 255)" },
              }),
            ],
          })
        )
      );
      expect(html).toContain('strokecolor="#007aff" fillcolor="#007aff"');
      expect(html).not.toContain("strokeweight");
    });
  });

  describe("squeeze resilience (a phone narrower than the mobile measurement)", () => {
    // Email-chrome gutters and narrower phones give the mobile copy less width than it was
    // measured at, and a squeezed row shrinks every cell a few percent. Content that was ONE
    // line on the Canvas must not wrap for that: nowrap holds its min-content width so the
    // spacer cells absorb the squeeze. Multi-line paragraphs keep wrapping naturally.
    const textLeaf = (rect: [number, number, number, number]) =>
      emit(
        tree(
          600,
          node("root", [0, 0, 600, 200], {
            id: "root",
            children: [
              node("text", rect, {
                id: "t",
                text: "Top Tips",
                styles: { lineHeight: "20px" },
              }),
            ],
          })
        )
      );

    it("keeps a single-line text leaf on one line (white-space: nowrap)", () => {
      // 54px wide, 20px tall at a 20px line-height: one line on the Canvas.
      const style = load(textLeaf([273, 0, 54, 20]))("#t").attr("style") || "";
      expect(style).toContain("white-space: nowrap");
    });

    it("lets a multi-line paragraph keep wrapping (no nowrap)", () => {
      // 56px tall at a 20px line-height: it already wrapped on the Canvas.
      const style = load(textLeaf([40, 0, 520, 56]))("#t").attr("style") || "";
      expect(style).not.toContain("white-space");
    });

    it("keeps a button label on one line", () => {
      const $ = load(
        emit(
          tree(
            600,
            node("root", [0, 0, 600, 60], {
              id: "root",
              children: [
                node("button", [223, 0, 154, 50], {
                  id: "cta",
                  text: "Secure you data",
                  href: "https://example.com",
                  styles: {
                    backgroundColor: "rgb(92, 153, 25)",
                    lineHeight: "24px",
                  },
                }),
              ],
            })
          )
        )
      );
      expect($("#cta").attr("style") || "").toContain("white-space: nowrap");
    });
  });

  describe("snapshot", () => {
    it("is stable for a representative two-block layout", () => {
      const t = tree(
        600,
        node("root", [0, 0, 600, 180], {
          id: "root",
          children: [
            node("text", [0, 0, 600, 40], {
              id: "title",
              text: "What's New?",
              styles: { fontSize: "32px", color: "rgb(17, 17, 17)" },
            }),
            node("button", [200, 80, 200, 44], {
              id: "cta",
              text: "Read more",
              href: "https://example.com",
              styles: {
                backgroundColor: "rgb(0, 122, 255)",
                color: "rgb(255, 255, 255)",
                borderRadius: "6px",
              },
            }),
          ],
        })
      );
      expect(emit(t)).toMatchSnapshot();
    });
  });

  describe("Sections pair by their Canvas slot", () => {
    // A placed Section: the Canvas list item, its slot, and a coloured block inside.
    const section = (slot: number, y: number, width: number, h = 40) =>
      node("container", [0, y, width, h], {
        id: "", // the Canvas list item has no id
        children: [
          node("container", [0, y, width, h], {
            id: `workspace-component-item-${slot}`,
            children: [
              node("text", [0, y, width, h], {
                id: `s${slot}_text`,
                text: `Section ${slot}`,
              }),
            ],
          }),
        ],
      });
    const page = (width: number, sections: MeasuredNode[]) =>
      tree(
        width,
        node("root", [0, 0, width, sections.length * 40], {
          id: "canvas-workspace-items-container",
          children: sections,
        })
      );

    it("keeps a Section shown only on mobile, in its place, and the rest paired", () => {
      // Slot 1 is empty on desktop (everything in it hidden there), so desktop has one
      // Section fewer. Pairing by position put slot 2 against slot 1 and lost mobile.
      const desktop = page(600, [section(0, 0, 600), section(2, 40, 600)]);
      const mobile = page(367, [
        section(0, 0, 367),
        section(1, 40, 367),
        section(2, 80, 367),
      ]);
      const body = emit(desktop, mobile);
      const $ = load(body);
      expect($(".pc-m #s1_text").length).toBe(1);
      expect($(".pc-d #s1_text").length).toBe(0);
      // Slot 1 sits between 0 and 2.
      expect(body.indexOf("s0_text")).toBeLessThan(body.indexOf("s1_text"));
      expect(body.indexOf("s1_text")).toBeLessThan(body.indexOf("s2_text"));
      // Slot 2 kept its own mobile rules instead of a restack against slot 1.
      expect($(".pc-m #s2_text").length).toBe(0);
      expect(collectMediaQuery(desktop, mobile)).toContain(
        "#workspace-component-item-2{max-width:367px!important}"
      );
    });

    it("hides on mobile a Section shown only on desktop", () => {
      const desktop = page(600, [section(0, 0, 600), section(1, 40, 600)]);
      const mobile = page(367, [section(0, 0, 367)]);
      const $ = load(emit(desktop, mobile));
      expect($(".pc-d #s1_text").length).toBe(1);
      expect($(".pc-m #s1_text").length).toBe(0);
      expect(collectMediaQuery(desktop, mobile)).toContain(
        ".pc-d { display: none !important; }"
      );
    });
  });

  describe("mobile: stretched buttons and small gaps", () => {
    // One Section holding a column of a title, a price 4px below it, and a button.
    const section = (
      width: number,
      priceGap: number,
      buttonWidth: number,
      stretched: boolean
    ) =>
      node("container", [0, 0, width, 200], {
        id: "product",
        children: [
          node("text", [0, 0, width, 34], { id: "title", text: "MacBook" }),
          node("text", [0, 34 + priceGap, 80, 24], {
            id: "price",
            text: "₦570,000",
          }),
          node("button", [0, 100, buttonWidth, 50], {
            id: "buy",
            text: "Buy now",
            href: "https://example.com",
            stretched,
            styles: { backgroundColor: "rgb(92, 153, 25)" },
          }),
        ],
      });
    const page = (width: number, s: MeasuredNode) =>
      tree(
        width,
        node("root", [0, 0, width, 200], {
          id: "canvas-workspace-items-container",
          children: [s],
        })
      );

    it("fills the cell with a button the mobile Canvas stretches", () => {
      const desktop = page(600, section(600, 4, 108, false));
      const mobile = page(367, section(367, 4, 367, true));
      const style = load(emit(desktop, mobile))("#buy").attr("style") || "";
      expect(style).toContain("display: inline-block");
      expect(collectMediaQuery(desktop, mobile)).toContain(
        "#buy{display:block!important}"
      );
    });

    it("draws a button stretched on desktop as a centred block", () => {
      const desktop = page(600, section(600, 4, 600, true));
      const style = load(emit(desktop))("#buy").attr("style") || "";
      expect(style).toContain("display: block");
      expect(style).toContain("text-align: center");
    });

    it("keeps a 4px gap on mobile, and drops one that's gone", () => {
      const desktop = page(600, section(600, 4, 108, false));
      const same = collectMediaQuery(
        desktop,
        page(367, section(367, 4, 108, false))
      );
      expect(same).not.toContain("display:none");
      const gone = collectMediaQuery(
        desktop,
        page(367, section(367, 0, 108, false))
      );
      expect(gone).toContain("display:none");
    });
  });
});
