import { project } from "@/composables/project/project";

// The canvas composable pulls in the API client; only removeClasses is used here.
jest.mock("@/composables/canvas/canvas", () => ({
  canvas: () => ({ removeClasses: (json: unknown) => json }),
}));

// A Section's default is the library version it was made from. The canvas used to replace
// it with the Section's edited json on load, and every save sent that back.
describe("formatProjectComponents", () => {
  const { formatProjectComponents } = project();
  const section = {
    id: "pc1",
    project: "p1",
    componentItem: { id: "ci1", name: "Banner 2" },
    json: [{ id: "title", textContent: "Edited" }],
    html: "<div>edited</div>",
    defaultJson: [{ id: "title", textContent: "Library" }],
    defaultHtml: "<div>library</div>",
    version: 3,
    componentItemHistory: "h3",
  };

  it("keeps the stored default instead of copying the edited json", () => {
    const [formatted] = formatProjectComponents([section]);
    expect(formatted.json).toEqual(section.json);
    expect(formatted.defaultJson).toEqual(section.defaultJson);
    expect(formatted.defaultHtml).toBe(section.defaultHtml);
  });

  it("falls back to the Section itself when no default is stored", () => {
    const [formatted] = formatProjectComponents([
      { ...section, defaultJson: undefined, defaultHtml: undefined },
    ]);
    expect(formatted.defaultJson).toEqual(section.json);
    expect(formatted.defaultHtml).toBe(section.html);
  });
});
