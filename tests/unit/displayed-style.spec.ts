import {
  displayedStyle,
  rgbToHex8,
} from "@/composables/canvas/panel/displayed-style";

const drawn = (values: Record<string, string>) => ({
  getPropertyValue: (p: string) => values[p] ?? "",
});

describe("what an empty field shows (backlog 22)", () => {
  it("colours read as the stored hex form", () => {
    expect(rgbToHex8("rgb(29, 30, 32)")).toBe("#1D1E20FF");
    expect(rgbToHex8("rgba(0, 0, 0, 0.5)")).toBe("#00000080");
    expect(
      displayedStyle(drawn({ color: "rgb(255, 255, 255)" }), "color")
    ).toBe("#FFFFFFFF");
  });

  it("alignment reads as left, center or right", () => {
    expect(displayedStyle(drawn({ "text-align": "start" }), "text-align")).toBe(
      "left"
    );
    expect(
      displayedStyle(drawn({ "text-align": "-webkit-center" }), "text-align")
    ).toBe("center");
    expect(displayedStyle(drawn({ "text-align": "end" }), "text-align")).toBe(
      "right"
    );
  });

  it("normal letter spacing reads 0px; normal line height reads about 1.2 times the size", () => {
    expect(
      displayedStyle(drawn({ "letter-spacing": "normal" }), "letter-spacing")
    ).toBe("0px");
    expect(
      displayedStyle(
        drawn({ "line-height": "normal", "font-size": "20px" }),
        "line-height"
      )
    ).toBe("24px");
    expect(
      displayedStyle(drawn({ "line-height": "28px" }), "line-height")
    ).toBe("28px");
  });

  it("padding reads as four sides", () => {
    expect(
      displayedStyle(
        drawn({ "padding-top": "8px", "padding-left": "4px" }),
        "padding"
      )
    ).toBe("8px 0px 0px 4px");
  });

  it("sizes and weights read as drawn; nothing drawn reads undefined", () => {
    expect(displayedStyle(drawn({ "font-size": "16px" }), "font-size")).toBe(
      "16px"
    );
    expect(displayedStyle(drawn({}), "margin-top")).toBeUndefined();
    expect(displayedStyle(null, "font-size")).toBeUndefined();
  });
});
