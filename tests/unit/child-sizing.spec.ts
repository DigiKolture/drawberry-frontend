import {
  readWidth,
  widthStyles,
  SizingInline,
  SizingRendered,
  Axis,
  WidthMode,
} from "@/composables/canvas/panel/child-sizing";

const rendered = (over: Partial<SizingRendered> = {}): SizingRendered => ({
  flexGrow: 0,
  alignSelf: "auto",
  parentAlignItems: "normal",
  ...over,
});

describe("widthStyles", () => {
  it("writes the same five styles for every choice", () => {
    for (const mode of ["fill", "fit", "fixed"] as WidthMode[])
      for (const axis of ["row", "column"] as Axis[])
        expect(Object.keys(widthStyles(mode, axis, 100)).sort()).toEqual(
          ["align-self", "flex", "max-width", "min-width", "width"].sort()
        );
  });

  it("Fill grows along a row and stretches across a column", () => {
    expect(widthStyles("fill", "row")).toMatchObject({
      flex: "1 1 0px",
      "align-self": "auto",
    });
    expect(widthStyles("fill", "column")).toMatchObject({
      flex: "0 0 auto",
      "align-self": "stretch",
    });
  });

  it("Fit opts out of a column's stretch", () => {
    expect(widthStyles("fit", "column")["align-self"]).toBe("flex-start");
    expect(widthStyles("fit", "row")["align-self"]).toBe("auto");
  });

  it("Fixed sets a whole number of px that gives way on a narrow screen", () => {
    expect(widthStyles("fixed", "row", 180.4)).toMatchObject({
      width: "180px",
      "max-width": "100%",
    });
  });

  it("reads back as the choice that wrote it", () => {
    for (const axis of ["row", "column"] as Axis[]) {
      const fill = widthStyles("fill", axis);
      expect(
        readWidth(
          fill,
          rendered({
            flexGrow: axis === "row" ? 1 : 0,
            alignSelf: fill["align-self"],
          }),
          axis
        ).mode
      ).toBe("fill");

      const fit = widthStyles("fit", axis);
      expect(
        readWidth(
          fit,
          rendered({
            alignSelf: fit["align-self"],
            parentAlignItems: "stretch",
          }),
          axis
        ).mode
      ).toBe("fit");

      expect(
        readWidth(widthStyles("fixed", axis, 140), rendered(), axis)
      ).toMatchObject({ mode: "fixed", fixedPx: 140 });
    }
  });
});

describe("readWidth: how component items size their children today", () => {
  const cases: [string, SizingInline, Partial<SizingRendered>, Axis, string][] =
    [
      ["nothing set, in a row", {}, {}, "row", "fit"],
      [
        "nothing set, stretched by its column",
        {},
        { parentAlignItems: "stretch" },
        "column",
        "fill",
      ],
      [
        "nothing set, column centres it",
        {},
        { parentAlignItems: "center" },
        "column",
        "fit",
      ],
      ["width: 100%", { width: "100%" }, {}, "column", "fill"],
      ["width: 33%", { width: "33%" }, {}, "row", "custom"],
      [
        "flex: 1 1 280px (wrapping cards)",
        { flex: "1 1 280px" },
        { flexGrow: 1 },
        "row",
        "fill",
      ],
      ["flex: 1 1 auto", { flex: "1 1 auto" }, { flexGrow: 1 }, "row", "fill"],
      ["width: 240px", { width: "240px" }, {}, "row", "fixed"],
      [
        "width: 240px; max-width: 100%",
        { width: "240px", "max-width": "100%" },
        {},
        "row",
        "fixed",
      ],
      [
        "width: 240px; max-width: 50%",
        { width: "240px", "max-width": "50%" },
        {},
        "row",
        "custom",
      ],
      [
        "flex: 0 0 120px; width: 120px",
        { flex: "0 0 120px", width: "120px" },
        {},
        "row",
        "fixed",
      ],
      ["flex: 0 0 120px", { flex: "0 0 120px" }, {}, "row", "fixed"],
      [
        "flex: 1 1 33.333%; max-width: 33.333%",
        { flex: "1 1 33.333%", "max-width": "33.333%" },
        { flexGrow: 1 },
        "row",
        "custom",
      ],
      [
        "width: auto; max-width: 100%",
        { width: "auto", "max-width": "100%" },
        {},
        "row",
        "fit",
      ],
      [
        "width: auto; max-width: 50%",
        { width: "auto", "max-width": "50%" },
        {},
        "row",
        "custom",
      ],
      ["max-width: 195px", { "max-width": "195px" }, {}, "row", "custom"],
      ["flex: 0 0 auto", { flex: "0 0 auto" }, {}, "row", "fit"],
      ["min-width: 0 only", { "min-width": "0" }, {}, "row", "fit"],
      [
        "width: 50%; max-width: 280px",
        { width: "50%", "max-width": "280px" },
        {},
        "row",
        "custom",
      ],
      [
        "align-self: center in a stretching column",
        {},
        { alignSelf: "center", parentAlignItems: "stretch" },
        "column",
        "fit",
      ],
    ];

  it.each(cases)("%s → %s", (_name, inline, r, axis, mode) => {
    expect(readWidth(inline, rendered(r), axis).mode).toBe(mode);
  });

  it("lists the styles as written, for the Custom note", () => {
    expect(
      readWidth(
        { flex: "1 1 33.333%", "max-width": "33.333%" },
        rendered({ flexGrow: 1 }),
        "row"
      ).raw
    ).toBe("flex: 1 1 33.333%; max-width: 33.333%");
  });
});
