import { groupControls } from "@/composables/canvas/panel/element-controls";

const el = (
  tag: string,
  opts: { text?: boolean; words?: string | null } = {}
) => ({
  id: `${tag}-${Math.random()}`,
  tag: { name: tag },
  types: opts.text ? ["editable", "text"] : ["editable"],
  textContent: opts.words === undefined ? null : opts.words,
});

describe("element controls standard (backlog 22)", () => {
  it("a container gets inner and outer spacing, no typography", () => {
    const { lead } = groupControls(el("div"));
    expect(lead).toEqual({
      spacing: { inner: true, outer: true },
      aroundImage: false,
      typography: false,
      align: false,
    });
  });

  it("a Section's first element gets inner spacing only", () => {
    const { lead } = groupControls(el("div"), [], true);
    expect(lead.spacing).toEqual({ inner: true, outer: false });
  });

  it("a paragraph gets spacing, typography and alignment, stored or not", () => {
    const { lead } = groupControls(el("div", { text: true, words: "Hi" }));
    expect(lead).toEqual({
      spacing: { inner: true, outer: true },
      aroundImage: false,
      typography: true,
      align: true,
    });
  });

  it("a title wrapping a link: the title aligns and spaces, the link's words take typography", () => {
    const { lead, members } = groupControls(el("div", { text: true }), [
      el("a", { text: true, words: "Read" }),
    ]);
    expect(lead).toEqual({
      spacing: { inner: true, outer: true },
      aroundImage: false,
      typography: false,
      align: true,
    });
    expect(members[0]).toEqual({
      spacing: null,
      typography: true,
      align: false,
    });
  });

  it("a button: the shape takes spacing, its label typography and alignment", () => {
    const { lead, members } = groupControls(el("div"), [
      el("a", { text: true, words: "Shop now" }),
      el("img"),
    ]);
    expect(lead).toEqual({
      spacing: { inner: true, outer: true },
      aroundImage: false,
      typography: false,
      align: false,
    });
    expect(members[0]).toEqual({
      spacing: null,
      typography: true,
      align: true,
    });
    expect(members[1]).toEqual({
      spacing: null,
      typography: false,
      align: false,
    });
  });

  it("a link-shaped button with a span label works the same", () => {
    const { members } = groupControls(el("a"), [
      el("span", { text: true, words: "See more" }),
    ]);
    expect(members[0]).toEqual({
      spacing: null,
      typography: true,
      align: true,
    });
  });

  it("a link selected on its own takes typography and alignment", () => {
    const { lead } = groupControls(
      el("a", { text: true, words: "Unsubscribe" })
    );
    expect(lead.typography).toBe(true);
    expect(lead.align).toBe(true);
  });

  it("an image in a box: the box's padding is the space around it, all four sides", () => {
    const box = el("div");
    const link = el("a");
    const { lead, members } = groupControls(el("img"), [box, link]);
    expect(lead.spacing).toBeNull();
    expect(members[0]).toEqual({
      spacing: { inner: true, outer: false },
      aroundImage: true,
      typography: false,
      align: false,
    });
    expect(members[1].spacing).toBeNull();
  });

  it("an image in a link only: the link's padding is the space around it", () => {
    const { lead, members } = groupControls(el("img"), [el("a")]);
    expect(lead.spacing).toBeNull();
    expect(members[0].spacing).toEqual({ inner: true, outer: false });
    expect(members[0].aroundImage).toBe(true);
  });

  it("an image without a wrapper gets the space above and below it", () => {
    const { lead } = groupControls(el("img"));
    expect(lead.spacing).toEqual({ inner: false, outer: true });
    expect(lead.aroundImage).toBe(true);
  });

  it("nothing selected: no controls", () => {
    expect(groupControls(null).lead.spacing).toBeNull();
  });
});
