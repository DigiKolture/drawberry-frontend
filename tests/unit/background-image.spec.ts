// Container background images (backlog 21): one field reads the image from the CSS style
// or a cell's `background` attribute, writes the CSS style, can hide it (keeping the URL),
// and the export draws it in Outlook too.

const mockState: any = { workspaceComponents: [] };
const mockCommit = jest.fn();
const mockUpdateHistory = jest.fn();

jest.mock("@/store", () => ({
  __esModule: true,
  default: {
    get getters() {
      return { "canvas/workspaceComponents": mockState.workspaceComponents };
    },
    commit: (...args: any[]) => mockCommit(...args),
    dispatch: jest.fn(),
  },
}));

jest.mock("@/composables/canvas/history", () => ({
  history: () => ({ updateHistory: mockUpdateHistory }),
}));

import * as cheerio from "cheerio";
import { readViewStyle } from "@/composables/canvas/elements/view-styles";
import {
  canHaveBackground,
  HIDDEN_IMAGE_STYLE,
  readBackgroundImage,
  urlFromCss,
  writeBackgroundImage,
} from "@/composables/canvas/panel/background-image";
import {
  backgroundImageOf,
  previewBackgroundImage,
  setBackgroundImage,
} from "@/composables/canvas/panel/background-image-writer";
import { emit } from "@/composables/canvas/compile/emit";
import { MeasuredNode } from "@/composables/canvas/compile/measured-tree";

/** What each view shows for a stored style (mobile follows desktop, backlog 13). */
const shown = (stored: unknown) => ({
  desktop: readViewStyle(stored, "desktop"),
  mobile: readViewStyle(stored, "mobile"),
});
const perView = (value: string) => ({ desktop: value, mobile: value });

describe("background image rules", () => {
  it("decides which elements take a background", () => {
    expect(canHaveBackground({ tag: { name: "div" }, types: [] })).toBe(true);
    expect(canHaveBackground({ tag: { name: "td" }, types: [] })).toBe(true);
    expect(canHaveBackground({ tag: { name: "div" }, types: ["text"] })).toBe(
      false
    );
    expect(canHaveBackground({ tag: { name: "img" }, types: [] })).toBe(false);
    expect(canHaveBackground({ tag: { name: "a" }, types: ["text"] })).toBe(
      false
    );
  });

  it("reads a url() in any quoting", () => {
    expect(urlFromCss("url('https://x.test/a.jpg')")).toBe(
      "https://x.test/a.jpg"
    );
    expect(urlFromCss('url("a b.png")')).toBe("a b.png");
    expect(urlFromCss("url(a.png)")).toBe("a.png");
    expect(urlFromCss("linear-gradient(red, blue)")).toBe("");
    expect(urlFromCss("")).toBe("");
  });

  it("reads the style, the cell attribute, or a hidden image", () => {
    expect(readBackgroundImage({ "background-image": "url('s.jpg')" })).toEqual(
      { url: "s.jpg", visible: true }
    );
    // The Canvas draws the attribute over the style, so the panel shows that one.
    expect(
      readBackgroundImage({ "background-image": "url('s.jpg')" }, "a.jpg")
    ).toEqual({ url: "a.jpg", visible: true });
    expect(
      readBackgroundImage({ [HIDDEN_IMAGE_STYLE]: "url('h.jpg')" })
    ).toEqual({ url: "h.jpg", visible: false });
    expect(readBackgroundImage({})).toEqual({ url: "", visible: true });
  });

  it("writes a new image with a default placement, keeping one already set", () => {
    expect(writeBackgroundImage({ url: "n.jpg", visible: true }, {})).toEqual({
      "background-image": "url('n.jpg')",
      "background-size": "cover",
      "background-position": "center",
      "background-repeat": "no-repeat",
    });
    expect(
      writeBackgroundImage(
        { url: "n.jpg", visible: true },
        { "background-size": "contain", "background-position": "top" }
      )
    ).toEqual({
      "background-image": "url('n.jpg')",
      "background-repeat": "no-repeat",
    });
  });

  it("hides an image keeping its URL, and shows it again", () => {
    const hidden = writeBackgroundImage({ url: "n.jpg", visible: false }, {});
    expect(hidden).toEqual({
      "background-image": "",
      [HIDDEN_IMAGE_STYLE]: "url('n.jpg')",
    });
    const shown = writeBackgroundImage(
      { url: "n.jpg", visible: true },
      { [HIDDEN_IMAGE_STYLE]: "url('n.jpg')", "background-size": "cover" }
    );
    expect(shown["background-image"]).toBe("url('n.jpg')");
    expect(shown[HIDDEN_IMAGE_STYLE]).toBe("");
  });

  it("removes the image and any hidden URL", () => {
    expect(
      writeBackgroundImage(
        { url: "", visible: true },
        { [HIDDEN_IMAGE_STYLE]: "url('n.jpg')" }
      )
    ).toEqual({ "background-image": "", [HIDDEN_IMAGE_STYLE]: "" });
  });
});

describe("setBackgroundImage", () => {
  const panelEl = () => ({
    id: "banner3_bannerPanel",
    tag: { name: "div" },
    types: [],
    attributes: {
      style: {
        value: {
          "background-color": perView("#111111"),
          "background-image": perView("url('old.jpg')"),
          "background-size": perView("cover"),
        },
      },
    },
  });
  const cell = () => ({
    id: "cell",
    tag: { name: "td" },
    types: [],
    attributes: {
      background: { value: "old-cell.jpg" },
      style: { value: {} },
    },
  });

  beforeEach(() => {
    mockCommit.mockReset();
    mockUpdateHistory.mockReset();
    mockState.workspaceComponents = [
      {
        id: "item1",
        json: [panelEl(), cell()],
        html:
          '<div id="banner3_bannerPanel" style="background-image:url(\'old.jpg\'); background-position:top"></div>' +
          '<table><tr><td id="cell" background="old-cell.jpg"></td></tr></table>',
      },
    ];
  });

  const el = (id: string) =>
    mockState.workspaceComponents[0].json.find((e: any) => e.id === id);

  it("replaces a style background image on every view, as one undo step", () => {
    expect(backgroundImageOf(el("banner3_bannerPanel")).url).toBe("old.jpg");
    const ok = setBackgroundImage(
      { componentItemId: "item1", elementId: "banner3_bannerPanel" },
      { url: "new.jpg", visible: true }
    );
    expect(ok).toBe(true);
    const styles = el("banner3_bannerPanel").attributes.style.value;
    expect(shown(styles["background-image"])).toEqual(
      perView("url('new.jpg')")
    );
    // Placement the markup already sets is left alone (it isn't overwritten with center).
    expect(styles["background-size"]).toEqual(perView("cover"));
    const groups = new Set(mockUpdateHistory.mock.calls.map(([a]) => a.group));
    expect(groups.size).toBe(1);
    expect(mockUpdateHistory.mock.calls[0][0]).toMatchObject({
      modifier: "background-image",
      previousValue: "url('old.jpg')",
      value: "url('new.jpg')",
    });
    expect(mockCommit).toHaveBeenCalledWith(
      "canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM",
      { elementId: "banner3_bannerPanel", componentIndex: 0 }
    );
  });

  it("starts a style the element doesn't store from its markup, so undo restores it", () => {
    setBackgroundImage(
      { componentItemId: "item1", elementId: "banner3_bannerPanel" },
      { url: "new.jpg", visible: true }
    );
    const position = mockUpdateHistory.mock.calls.find(
      ([a]) => a.modifier === "background-position"
    );
    // The markup's "top" is kept: the write is skipped, nothing to undo.
    expect(position).toBeUndefined();
    const repeat = mockUpdateHistory.mock.calls.find(
      ([a]) => a.modifier === "background-repeat"
    );
    expect(repeat?.[0]).toMatchObject({
      previousValue: "",
      value: "no-repeat",
    });
  });

  it("keeps a cell's background attribute in step with the style", () => {
    expect(backgroundImageOf(el("cell")).url).toBe("old-cell.jpg");
    setBackgroundImage(
      { componentItemId: "item1", elementId: "cell" },
      { url: "new.jpg", visible: true }
    );
    expect(el("cell").attributes.background.value).toBe("new.jpg");
    expect(el("cell").attributes.style.value["background-image"].desktop).toBe(
      "url('new.jpg')"
    );

    setBackgroundImage(
      { componentItemId: "item1", elementId: "cell" },
      { url: "new.jpg", visible: false }
    );
    expect(el("cell").attributes.background.value).toBe("");
    expect(backgroundImageOf(el("cell"))).toEqual({
      url: "new.jpg",
      visible: false,
    });
  });

  it("gives a container with no image its first one", () => {
    mockState.workspaceComponents[0].json.push({
      id: "plain",
      tag: { name: "div" },
      types: [],
      attributes: { style: { value: {} } },
    });
    setBackgroundImage(
      { componentItemId: "item1", elementId: "plain" },
      { url: "first.jpg", visible: true }
    );
    expect(
      shown(el("plain").attributes.style.value["background-image"])
    ).toEqual(perView("url('first.jpg')"));
  });

  it("returns false for an element that's gone", () => {
    expect(
      setBackgroundImage(
        { componentItemId: "item1", elementId: "nope" },
        { url: "x.jpg", visible: true }
      )
    ).toBe(false);
  });

  it("previews an upload on the Canvas without saving it, then puts it back", () => {
    const target = { componentItemId: "item1", elementId: "cell" };
    previewBackgroundImage(target, "blob:local");
    let $ = cheerio.load(mockState.workspaceComponents[0].html);
    expect($("#cell").attr("background")).toBe("blob:local");
    expect(el("cell").attributes.background.value).toBe("old-cell.jpg");
    previewBackgroundImage(target, null);
    $ = cheerio.load(mockState.workspaceComponents[0].html);
    expect($("#cell").attr("background")).toBe("old-cell.jpg");
  });
});

describe("export: background images in Outlook", () => {
  const container = (styles: MeasuredNode["styles"]): MeasuredNode => ({
    id: "root",
    role: "root",
    rect: { x: 0, y: 0, width: 600, height: 300 },
    styles: {},
    children: [
      {
        id: "panel",
        role: "container",
        rect: { x: 0, y: 0, width: 600, height: 300 },
        styles,
        children: [
          {
            id: "title",
            role: "text",
            rect: { x: 40, y: 40, width: 520, height: 40 },
            styles: { fontSize: "32px", lineHeight: "40px" },
            text: "Hello",
            children: [],
          },
        ],
      },
    ],
  });

  it("adds the background attribute and a VML fill with the colour behind it", () => {
    const html = emit({
      contentWidth: 600,
      root: container({
        backgroundColor: "rgb(17, 17, 17)",
        backgroundImage: 'url("https://cdn.test/bg.jpg")',
        backgroundSize: "cover",
      }),
    });
    expect(html).toContain('background="https://cdn.test/bg.jpg"');
    expect(html).toContain("<!--[if gte mso 9]><v:rect");
    expect(html).toContain('<v:fill type="frame"');
    expect(html).toContain('src="https://cdn.test/bg.jpg"');
    expect(html).toContain('color="#111111"');
    expect(html).toContain("</v:textbox></v:rect><![endif]-->");
    // The text is still there, inside the drawn rectangle.
    expect(html).toContain("Hello");
  });

  it("leaves containers without an image (or with a gradient) alone", () => {
    const plain = emit({
      contentWidth: 600,
      root: container({ backgroundColor: "rgb(17, 17, 17)" }),
    });
    expect(plain).not.toContain("v:rect");
    const gradient = emit({
      contentWidth: 600,
      root: container({ backgroundImage: "linear-gradient(red, blue)" }),
    });
    expect(gradient).not.toContain("v:rect");
    expect(gradient).not.toContain(' background="');
  });
});
