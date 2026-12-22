import { textGroupToFill } from "@/composables/canvas/elements/text-group-fill";

// A Feature-3-like card: a column that centres its items, holding a header group of two
// texts that never said how wide it is.
const card = (headerStyle = "", cardAlign = "center") => `
<div id="card" class="editable" style="display:flex;flex-direction:column;gap:0px;align-items:${cardAlign};">
  <div id="header" class="editable" style="display:flex;flex-direction:column;gap:10px;align-items:stretch;${headerStyle}">
    <div id="title" class="editable text">Did you know?</div>
    <div id="body" class="editable text">A long paragraph.</div>
  </div>
  <div id="cta_buttonGroup" class="editable" style="display:flex;gap:12px;align-items:center;">
    <a id="cta_button" class="editable text">Go</a>
    <a id="cta_button2" class="editable text">More</a>
  </div>
  <div id="icons" class="editable" style="display:flex;gap:32px;align-items:center;">
    <a id="icon1Link" parent="icon1" class="editable"><img id="icon1" class="editable" children="icon1Link"></a>
    <img id="icon2" class="editable">
  </div>
</div>`;

const el = (
  id: string,
  style: Record<string, Record<string, string>> = {}
) => ({
  id,
  attributes: { style: { value: style } },
});
const json = () => [
  el("card"),
  el("header"),
  el("title"),
  el("body"),
  el("cta_buttonGroup"),
  el("cta_button"),
  el("cta_button2"),
  el("icons"),
  el("icon1Link"),
  el("icon1"),
  el("icon2"),
];
const BPS = ["desktop", "mobile"];

describe("hiding a text in a group that hugs it", () => {
  it("makes the group fill on every breakpoint it hugs on", () => {
    expect(textGroupToFill(card(), json(), ["body"], BPS)).toEqual({
      groupId: "header",
      breakpoints: ["desktop", "mobile"],
    });
  });

  it("only on the breakpoints where its column doesn't stretch", () => {
    const j = json();
    j[0].attributes.style.value = {
      "align-items": { desktop: "center", mobile: "stretch" },
    };
    expect(textGroupToFill(card(), j, ["body"], BPS)?.breakpoints).toEqual([
      "desktop",
    ]);
  });

  it("leaves a group that says how wide it is: Fill, Fit or Fixed", () => {
    for (const style of [
      "align-self:stretch;",
      "align-self:flex-start;",
      "width:300px;",
    ])
      expect(textGroupToFill(card(style), json(), ["body"], BPS)).toBeNull();
    const j = json();
    j[1].attributes.style.value = {
      "align-self": { desktop: "flex-start", mobile: "" },
    };
    expect(textGroupToFill(card(), j, ["body"], BPS)?.breakpoints).toEqual([
      "mobile",
    ]);
  });

  it("leaves a group whose column stretches it already", () => {
    expect(textGroupToFill(card("", "stretch"), json(), ["body"], BPS)).toBe(
      null
    );
  });

  it("leaves button groups and icon rows to size to their content", () => {
    expect(textGroupToFill(card(), json(), ["cta_button"], BPS)).toBeNull();
    expect(
      textGroupToFill(card(), json(), ["icon1", "icon1Link"], BPS)
    ).toBeNull();
  });
});
