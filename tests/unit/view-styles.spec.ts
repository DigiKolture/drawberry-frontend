import {
  canDiffer,
  mobileHasOwn,
  putViewStyle,
  readViewStyle,
  tidyViewStyles,
  undoViewStyle,
  writeViewStyle,
} from "@/composables/canvas/elements/view-styles";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";

const { DESKTOP, MOBILE } = CanvasBreakpoints;

describe("view styles: mobile follows desktop until it's changed on mobile", () => {
  it("reads desktop's value on mobile until mobile has its own", () => {
    expect(readViewStyle({ desktop: "24px" }, MOBILE)).toBe("24px");
    expect(readViewStyle({ desktop: "24px", mobile: "16px" }, MOBILE)).toBe(
      "16px"
    );
    expect(readViewStyle({ desktop: "24px", mobile: "16px" }, DESKTOP)).toBe(
      "24px"
    );
    expect(readViewStyle("8px", MOBILE)).toBe("8px");
    expect(readViewStyle(undefined, MOBILE)).toBeUndefined();
  });

  it("lets layout, spacing, sizes, weight and text alignment differ; not colours or fonts", () => {
    for (const style of ["padding", "gap", "width", "font-size", "text-align"])
      expect(canDiffer(style)).toBe(true);
    expect(canDiffer("font-weight")).toBe(true);
    for (const style of ["color", "background-color", "font-family", "border"])
      expect(canDiffer(style)).toBe(false);
  });

  it("a desktop edit reaches mobile when mobile has no value of its own", () => {
    const entry: any = { desktop: "24px" };
    const changes = writeViewStyle(entry, "font-size", "32px", DESKTOP);
    expect(entry).toEqual({ desktop: "32px" });
    expect(readViewStyle(entry, MOBILE)).toBe("32px");
    expect(changes).toEqual([
      { view: DESKTOP, previous: "24px", next: "32px" },
    ]);
  });

  it("a desktop edit leaves mobile's own value alone", () => {
    // The Library centres this title on mobile; aligning it on desktop kept wiping that.
    const entry: any = { desktop: "left", mobile: "center" };
    writeViewStyle(entry, "text-align", "right", DESKTOP);
    expect(entry).toEqual({ desktop: "right", mobile: "center" });
  });

  it("a mobile edit gives mobile its own value; desktop's value follows again", () => {
    const entry: any = { desktop: "24px" };
    writeViewStyle(entry, "padding", "12px", MOBILE);
    expect(entry).toEqual({ desktop: "24px", mobile: "12px" });
    const changes = writeViewStyle(entry, "padding", "24px", MOBILE);
    expect(entry).toEqual({ desktop: "24px" });
    expect(changes).toEqual([{ view: MOBILE, previous: "12px", next: null }]);
  });

  it("a style that can't differ, edited on mobile, changes desktop and drops mobile's", () => {
    const entry: any = { desktop: "#000", mobile: "#111" };
    const changes = writeViewStyle(entry, "color", "#f00", MOBILE);
    expect(entry).toEqual({ desktop: "#f00" });
    expect(changes).toEqual([
      { view: DESKTOP, previous: "#000", next: "#f00" },
      { view: MOBILE, previous: "#111", next: null },
    ]);
  });

  it("records nothing when nothing changes", () => {
    const entry: any = { desktop: "8px" };
    expect(writeViewStyle(entry, "gap", "8px", DESKTOP)).toEqual([]);
    expect(writeViewStyle(entry, "gap", "8px", MOBILE)).toEqual([]);
  });

  it("undo puts one view's value back; null on mobile follows desktop", () => {
    const entry: any = { desktop: "24px", mobile: "12px" };
    putViewStyle(entry, MOBILE, null);
    expect(mobileHasOwn(entry)).toBe(false);
    putViewStyle(entry, MOBILE, "12px");
    expect(entry).toEqual({ desktop: "24px", mobile: "12px" });
  });

  it("tidies a saved element without changing how it looks", () => {
    const element = {
      attributes: {
        style: {
          value: {
            padding: { desktop: "24px", mobile: "24px" },
            width: { desktop: "560px", mobile: "100%" },
            "font-weight": { desktop: "700", mobile: "500" },
            margin: { desktop: null, mobile: "0 auto" },
            color: { desktop: "#000", mobile: "#000" },
            "background-color": { desktop: "#fff", mobile: "#eee" },
            "border-radius": "8px",
          },
        },
      },
    };
    expect(tidyViewStyles(element)).toBe(true);
    expect(element.attributes.style.value).toEqual({
      padding: { desktop: "24px" },
      width: { desktop: "560px", mobile: "100%" },
      "font-weight": { desktop: "700", mobile: "500" },
      margin: { desktop: null, mobile: "0 auto" },
      color: { desktop: "#000" },
      "background-color": { desktop: "#fff" },
      "border-radius": "8px",
    });
    expect(tidyViewStyles(element)).toBe(false);
  });

  describe("undo and redo", () => {
    it("put a mobile value back, and take it away so mobile follows desktop", () => {
      const entry: any = { desktop: "24px" };
      const action = { breakpoint: MOBILE, scoped: true };
      undoViewStyle(entry, "padding", action, "12px");
      expect(entry).toEqual({ desktop: "24px", mobile: "12px" });
      undoViewStyle(entry, "padding", action, null);
      expect(entry).toEqual({ desktop: "24px" });
    });

    it("undo a colour edited on mobile: desktop's value comes back, mobile's too", () => {
      const entry: any = { desktop: "#f00" };
      undoViewStyle(
        entry,
        "color",
        { breakpoint: DESKTOP, scoped: true },
        "#000"
      );
      undoViewStyle(
        entry,
        "color",
        { breakpoint: MOBILE, scoped: true },
        "#111"
      );
      expect(entry).toEqual({ desktop: "#000", mobile: "#111" });
    });

    it("an entry saved before mobile followed desktop sets both views", () => {
      const entry: any = { desktop: "#000", mobile: "#000" };
      undoViewStyle(entry, "color", { breakpoint: MOBILE }, "#f00");
      expect(entry).toEqual({ desktop: "#f00" });
      undoViewStyle(entry, "color", {}, "#0f0");
      expect(entry).toEqual({ desktop: "#0f0" });
    });

    it("a saved 'follow desktop' entry for a colour stays on mobile", () => {
      const entry: any = { desktop: "#000", mobile: "#111" };
      undoViewStyle(entry, "color", { breakpoint: MOBILE }, null);
      expect(entry).toEqual({ desktop: "#000" });
    });
  });
});
