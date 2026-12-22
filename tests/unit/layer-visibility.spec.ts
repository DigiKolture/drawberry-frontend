// Hiding a layer (backlog 09): the whole layer hides as one undo step, a layer hidden in
// part draws as one again, and hiding never changes the element's own layout.

const mockState: any = { workspaceComponents: [], breakpoint: "desktop" };
const mockCommit = jest.fn();
const mockUpdateHistory = jest.fn();

jest.mock("@/store", () => ({
  __esModule: true,
  default: {
    get getters() {
      return {
        "canvas/workspaceComponents": mockState.workspaceComponents,
        "canvas/breakpoint": mockState.breakpoint,
      };
    },
    commit: (...args: any[]) => mockCommit(...args),
    dispatch: jest.fn(),
  },
}));

jest.mock("@/composables/canvas/history", () => ({
  history: () => ({ updateHistory: mockUpdateHistory }),
}));

import * as cheerio from "cheerio";
import {
  layerElementIds,
  syncGroupedVisibility,
  visibilityOf,
} from "@/composables/canvas/elements/layer-visibility";
import {
  setLayerViewOnly,
  setLayerVisibility,
} from "@/composables/canvas/panel/visibility-writer";
import { updateDom } from "@/composables/canvas/update_dom";

const perView = (value: string) => ({ desktop: value, mobile: value });

// A social icon: the image is the layer, the link around it is drawn with it.
const icon = (n: number, visibility = "show") => [
  {
    id: `icon${n}Link`,
    parent: `icon${n}Image`,
    children: [],
    visibility,
    types: [],
    attributes: { style: { value: {} } },
  },
  {
    id: `icon${n}Image`,
    parent: null,
    children: [`icon${n}Link`],
    visibility,
    types: [],
    attributes: { style: { value: {} } },
  },
];

beforeEach(() => {
  mockCommit.mockReset();
  mockUpdateHistory.mockReset();
});

describe("which elements a layer is drawn with", () => {
  it("is the layer's element plus its grouped elements", () => {
    const json = [...icon(1), ...icon(2)];
    expect(layerElementIds(json, "icon1Image").sort()).toEqual([
      "icon1Image",
      "icon1Link",
    ]);
    expect(layerElementIds(json, "missing")).toEqual([]);
  });

  it("reads a missing visibility as shown", () => {
    expect(visibilityOf({})).toBe("show");
    expect(visibilityOf({ visibility: "ghost" })).toBe("ghost");
  });
});

describe("a layer hidden in part", () => {
  it("follows the layer's own element, both ways", () => {
    // Saved while only the image was hidden.
    const hiddenImage = icon(1);
    hiddenImage[1].visibility = "none";
    // Left by an undo that restored only the image.
    const hiddenLink = icon(2);
    hiddenLink[0].visibility = "none";
    const json = [...hiddenImage, ...hiddenLink];

    const changed = syncGroupedVisibility(json).map((el) => el.id);

    expect(changed.sort()).toEqual(["icon1Link", "icon2Link"]);
    expect(json.map((el) => `${el.id}:${el.visibility}`)).toEqual([
      "icon1Link:none",
      "icon1Image:none",
      "icon2Link:show",
      "icon2Image:show",
    ]);
    expect(syncGroupedVisibility(json)).toEqual([]);
  });
});

describe("hiding a layer from the panel or Layers", () => {
  it("hides the image and its link as one undo step, each redrawn", () => {
    const json = [...icon(1), ...icon(2)];
    mockState.workspaceComponents = [{ id: "s1", json }];

    expect(
      setLayerVisibility(
        { componentItemId: "s1", elementId: "icon2Image" },
        "none"
      )
    ).toBe(true);

    expect(json.find((el) => el.id === "icon2Image")?.visibility).toBe("none");
    expect(json.find((el) => el.id === "icon2Link")?.visibility).toBe("none");
    expect(json.find((el) => el.id === "icon1Link")?.visibility).toBe("show");

    const entries = mockUpdateHistory.mock.calls.map(([a]) => a);
    expect(entries.map((a) => a.elementId).sort()).toEqual([
      "icon2Image",
      "icon2Link",
    ]);
    expect(new Set(entries.map((a) => a.group)).size).toBe(1);
    expect(entries.every((a) => a.previousValue === "show")).toBe(true);

    const redrawn = mockCommit.mock.calls
      .filter(([type]) => type === "canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM")
      .map(([, payload]) => payload.elementId)
      .sort();
    expect(redrawn).toEqual(["icon2Image", "icon2Link"]);
  });

  it("brings back a link an earlier undo left hidden", () => {
    const json = icon(1);
    json[0].visibility = "none"; // the link
    mockState.workspaceComponents = [{ id: "s1", json }];

    setLayerVisibility(
      { componentItemId: "s1", elementId: "icon1Image" },
      "show"
    );

    expect(json[0].visibility).toBe("show");
    expect(mockUpdateHistory).toHaveBeenCalledTimes(1);
  });

  it("does nothing for a layer that no longer exists", () => {
    mockState.workspaceComponents = [{ id: "s1", json: icon(1) }];
    expect(
      setLayerVisibility({ componentItemId: "s1", elementId: "gone" }, "none")
    ).toBe(false);
    expect(
      setLayerVisibility(
        { componentItemId: "s2", elementId: "icon1Image" },
        "none"
      )
    ).toBe(false);
    expect(mockUpdateHistory).not.toHaveBeenCalled();
  });
});

describe("drawing a hidden element", () => {
  const { updateElementDom } = updateDom();
  const header = (visibility: string, display?: string) => ({
    id: "header",
    types: [],
    visibility,
    attributes: {
      style: {
        value: display
          ? { display: perView(display), gap: perView("10px") }
          : { gap: perView("10px") },
      },
    },
  });
  const html = `<div component><div id="header" style="display:flex; gap:10px"><p>a</p></div></div>`;
  const styleOf = (out: string) => cheerio.load(out)("#header").attr("style");
  const displayOf = (out: string) =>
    cheerio.load(out)("#header").css("display");

  it("keeps its space without losing its display", () => {
    const out = updateElementDom(html, header("ghost", "flex"));
    expect(displayOf(out)).toBe("flex");
    expect(styleOf(out)).toContain("visibility: hidden");
  });

  it("keeps a display that only the markup sets, when hidden and shown again", () => {
    const hidden = updateElementDom(html, header("none"));
    expect(displayOf(hidden)).toBe("none");
    const ghost = updateElementDom(hidden, header("ghost"));
    expect(displayOf(ghost)).toBe("flex");
    const shown = updateElementDom(
      updateElementDom(ghost, header("none")),
      header("show")
    );
    expect(displayOf(shown)).toBe("flex");
    expect(cheerio.load(shown)("#header").attr("data-shown-display")).toBe(
      undefined
    );
    expect(styleOf(shown)).not.toContain("visibility: hidden");
  });
});

describe("hiding on one view only (backlog 13)", () => {
  const field = (json: any[], id: string, key: string) =>
    json.find((el) => el.id === id)?.[key];

  it("hides on both views until mobile has its own visibility", () => {
    const json = icon(1);
    mockState.workspaceComponents = [{ id: "s1", json }];
    setLayerVisibility(
      { componentItemId: "s1", elementId: "icon1Image" },
      "none",
      "mobile"
    );
    const layer = json.find((el) => el.id === "icon1Image");
    expect(visibilityOf(layer, "desktop")).toBe("none");
    expect(visibilityOf(layer, "mobile")).toBe("none");
  });

  it("turned on, hides it on mobile and leaves desktop shown, as the whole layer", () => {
    const json = icon(1);
    mockState.workspaceComponents = [{ id: "s1", json }];
    const target = { componentItemId: "s1", elementId: "icon1Image" };
    setLayerViewOnly(target, true);
    // Nothing changes on screen when it's turned on.
    expect(field(json, "icon1Image", "mobileVisibility")).toBe("show");
    expect(field(json, "icon1Link", "mobileVisibility")).toBe("show");

    mockUpdateHistory.mockReset();
    setLayerVisibility(target, "none", "mobile");
    for (const id of ["icon1Image", "icon1Link"]) {
      const el = json.find((e) => e.id === id);
      expect(visibilityOf(el, "mobile")).toBe("none");
      expect(visibilityOf(el, "desktop")).toBe("show");
    }
    const entries = mockUpdateHistory.mock.calls.map(([a]) => a);
    expect(entries.every((a) => a.modifier === "mobileVisibility")).toBe(true);
    expect(new Set(entries.map((a) => a.group)).size).toBe(1);

    // On desktop it changes desktop only.
    setLayerVisibility(target, "ghost", "desktop");
    const layer = json.find((el) => el.id === "icon1Image");
    expect(visibilityOf(layer, "desktop")).toBe("ghost");
    expect(visibilityOf(layer, "mobile")).toBe("none");
  });

  it("turned off, mobile follows desktop again", () => {
    const json = icon(1);
    json.forEach((el: any) => (el.mobileVisibility = "none"));
    mockState.workspaceComponents = [{ id: "s1", json }];
    setLayerViewOnly({ componentItemId: "s1", elementId: "icon1Image" }, false);
    for (const el of json) {
      expect("mobileVisibility" in el).toBe(false);
      expect(visibilityOf(el, "mobile")).toBe("show");
    }
    const entries = mockUpdateHistory.mock.calls.map(([a]) => a);
    expect(
      entries.every((a) => a.value === null && a.previousValue === "none")
    ).toBe(true);
  });

  it("a layer hidden on mobile in part draws as one again", () => {
    const json = icon(1);
    (json[1] as any).mobileVisibility = "none"; // the image, the layer
    expect(syncGroupedVisibility(json).map((el) => el.id)).toEqual([
      "icon1Link",
    ]);
    expect((json[0] as any).mobileVisibility).toBe("none");
  });

  it("draws mobile's own visibility on mobile only", () => {
    mockState.breakpoint = "mobile";
    const { updateElementDom } = updateDom();
    const el = {
      id: "header",
      types: [],
      visibility: "show",
      mobileVisibility: "none",
      attributes: { style: { value: {} } },
    };
    const html = `<div component><div id="header" style="display:flex"></div></div>`;
    expect(
      cheerio.load(updateElementDom(html, el))("#header").css("display")
    ).toBe("none");
    mockState.breakpoint = "desktop";
    // updateDom reads the view it's made on.
    expect(
      cheerio
        .load(updateDom().updateElementDom(html, el))("#header")
        .css("display")
    ).toBe("flex");
  });
});
