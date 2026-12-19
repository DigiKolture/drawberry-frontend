import {
  fontWeightName,
  weightOptions,
} from "@/composables/canvas/font-weights";

// Google Fonts list weights as variants ("regular", "700", "700italic"). Every one of the
// 1,631 fonts uses only the nine standard weights, so each gets one standard name.

describe("weight names", () => {
  it.each([
    [100, "Thin"],
    [200, "Extra Light"],
    [300, "Light"],
    [400, "Regular"],
    [500, "Medium"],
    [600, "Semi Bold"],
    [700, "Bold"],
    [800, "Extra Bold"],
    [900, "Black"],
    ["700", "Bold"],
    ["bold", "Bold"],
    ["normal", "Regular"],
    [450, "450"],
  ])("%p is %p", (weight, name) => {
    expect(fontWeightName(weight)).toBe(name);
  });
});

describe("weight options for a font", () => {
  it("lists the font's upright weights, lightest first, by name", () => {
    expect(
      weightOptions(["700", "regular", "300", "italic", "700italic"], "400")
    ).toEqual([
      { value: "300", label: "Light" },
      { value: "400", label: "Regular" },
      { value: "700", label: "Bold" },
    ]);
  });

  it("treats an italic-only font as Regular", () => {
    expect(weightOptions(["italic"], "400")).toEqual([
      { value: "400", label: "Regular" },
    ]);
  });

  it("keeps a stored weight the font doesn't have, marked as missing", () => {
    expect(weightOptions(["300", "500", "700"], "400")).toEqual([
      { value: "300", label: "Light" },
      { value: "400", label: "Regular · not in this font" },
      { value: "500", label: "Medium" },
      { value: "700", label: "Bold" },
    ]);
  });

  it("matches stored keywords to their number", () => {
    expect(weightOptions(["regular", "700"], "bold")).toEqual([
      { value: "400", label: "Regular" },
      { value: "700", label: "Bold" },
    ]);
  });
});
