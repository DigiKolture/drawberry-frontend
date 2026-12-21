import {
  canHaveBorders,
  formatRadius,
  parseLine,
  readOutline,
  readRadius,
  sharedLine,
  writeOutline,
  writeSides,
} from "@/composables/canvas/panel/borders";

describe("an outline", () => {
  it("reads a width, style and colour in any order", () => {
    expect(parseLine("1px solid #D2D2D2")).toEqual({
      width: 1,
      style: "solid",
      color: "#D2D2D2FF",
    });
    expect(parseLine("dashed 2px rgb(30, 31, 38)")).toEqual({
      width: 2,
      style: "dashed",
      color: "#1E1F26FF",
    });
  });

  it("reads a border:0 reset as no line", () => {
    expect(parseLine("0")?.width).toBe(0);
    expect(parseLine("none")?.width).toBe(0);
    expect(parseLine("")).toBeNull();
    expect(parseLine(undefined)).toBeNull();
  });

  it("is one line on every side when only `border` is set", () => {
    const outline = readOutline({ border: "1px solid #E9E9E9" });
    expect(outline.perSide).toBe(false);
    expect(sharedLine(outline)).toEqual({
      width: 1,
      style: "solid",
      color: "#E9E9E9FF",
    });
  });

  it("opens per side when a side is set, like the divider's border-top", () => {
    const outline = readOutline({
      border: "0",
      "border-top": "1px solid #E9E9E9",
    });
    expect(outline.perSide).toBe(true);
    expect(outline.sides.top.width).toBe(1);
    expect(outline.sides.bottom.width).toBe(0);
    expect(sharedLine(outline)).toBeNull();
  });

  it("writes `border` for every side, and clears the sides", () => {
    expect(
      writeOutline(
        { width: 2, style: "dotted", color: "#000000FF" },
        { "border-top": "1px solid #E9E9E9", border: "0" }
      )
    ).toEqual({ border: "2px dotted #000000FF", "border-top": "" });
  });

  it("writes each side, and turns off a `border` that draws a line", () => {
    const line = { width: 1, style: "solid" as const, color: "#000000FF" };
    const none = { ...line, width: 0 };
    const sides = { top: line, right: none, bottom: line, left: none };
    expect(writeSides(sides, { border: "3px solid #FF0000FF" })).toEqual({
      border: "0",
      "border-top": "1px solid #000000FF",
      "border-right": "0px solid #000000FF",
      "border-bottom": "1px solid #000000FF",
      "border-left": "0px solid #000000FF",
    });
  });

  it("keeps an image's border:0 reset when writing sides", () => {
    const line = { width: 1, style: "solid" as const, color: "#000000FF" };
    const sides = { top: line, right: line, bottom: line, left: line };
    expect(writeSides(sides, { border: "0" })).not.toHaveProperty("border");
  });
});

describe("a radius", () => {
  it("reads one value for every corner", () => {
    expect(readRadius("8px")).toEqual([8, 8, 8, 8]);
    expect(readRadius("0")).toEqual([0, 0, 0, 0]);
    expect(readRadius(undefined)).toEqual([0, 0, 0, 0]);
  });

  it("reads two, three or four values in CSS order", () => {
    expect(readRadius("12px 8px")).toEqual([12, 8, 12, 8]);
    expect(readRadius("12px 8px 4px")).toEqual([12, 8, 4, 8]);
    expect(readRadius("12px 8px 4px 2px")).toEqual([12, 8, 4, 2]);
  });

  it("shows a value it can't edit as blank, without changing it", () => {
    expect(readRadius("50%").every(Number.isNaN)).toBe(true);
  });

  it("writes one value when every corner matches, else four", () => {
    expect(formatRadius([8, 8, 8, 8])).toBe("8px");
    expect(formatRadius([12, 8, 8, 8])).toBe("12px 8px 8px 8px");
  });
});

describe("which elements get Borders", () => {
  it("are containers and images, not text or links", () => {
    expect(canHaveBorders({ tag: { name: "div" }, types: ["editable"] })).toBe(
      true
    );
    expect(canHaveBorders({ tag: { name: "img" }, types: ["editable"] })).toBe(
      true
    );
    expect(
      canHaveBorders({ tag: { name: "div" }, types: ["editable", "text"] })
    ).toBe(false);
    expect(canHaveBorders({ tag: { name: "a" }, types: ["editable"] })).toBe(
      false
    );
  });
});
