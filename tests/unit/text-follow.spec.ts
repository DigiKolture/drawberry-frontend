import {
  columnTexts,
  followsColumn,
  normalTextAlign,
  textAlignFor,
} from "@/composables/canvas/panel/text-follow";

describe("text lines following their column", () => {
  it("matches each column alignment to a text alignment", () => {
    expect(textAlignFor("flex-start")).toBe("left");
    expect(textAlignFor("stretch")).toBe("left");
    expect(textAlignFor("center")).toBe("center");
    expect(textAlignFor("flex-end")).toBe("right");
    expect(normalTextAlign("start")).toBe("left");
    expect(normalTextAlign("end")).toBe("right");
  });

  it("follows both ways: left to centre and back", () => {
    expect(followsColumn("start", "flex-start")).toBe(true);
    expect(followsColumn("center", "center")).toBe(true);
    expect(followsColumn("left", "stretch")).toBe(true);
  });

  it("leaves a text the user aligned differently", () => {
    expect(followsColumn("right", "flex-start")).toBe(false);
    expect(followsColumn("justify", "flex-start")).toBe(false);
    expect(followsColumn("left", "center")).toBe(false);
  });

  it("finds a column's texts, through a link, but not in groups or buttons", () => {
    const html = `
<div id="col" class="editable">
  <div id="title" class="editable text">Title</div>
  <a id="bodyLink" parent="body" class="editable"><div id="body" class="editable text">Body</div></a>
  <div id="group" class="editable"><div id="a" class="editable text">A</div><div id="b" class="editable text">B</div></div>
  <div id="cta_buttonGroup" class="editable"><a id="cta_button" class="editable text">Go</a></div>
  <a id="cta_button2" class="editable text">More</a>
  <img id="pic" class="editable">
</div>`;
    expect(columnTexts(html, "col")).toEqual(["title", "body"]);
  });
});
