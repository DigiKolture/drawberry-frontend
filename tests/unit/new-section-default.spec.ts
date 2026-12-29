import { project } from "@/composables/project/project";

// project() only needs removeClasses from the canvas, which would load the whole store.
jest.mock("@/composables/canvas/canvas", () => ({
  canvas: () => ({ removeClasses: (json: unknown) => json }),
}));

// A new Section keeps the library version it was made from as its default. Editing the
// Section must not edit that default: the Edge to edge switch turns off back to it, and a
// Library upgrade measures the user's edits against it.
describe("a new Section's default", () => {
  it("is its own copy, not the Section's json", () => {
    const item = {
      id: "item1",
      name: "Image 1",
      html: "<div></div>",
      json: [
        {
          id: "image1_imageContainer",
          attributes: { style: { value: { padding: "20px 40px" } } },
        },
      ],
    };
    const { createProjectComponentObj } = project();
    // The add path passes the same array as the Section's json and the item's json.
    const section = createProjectComponentObj(
      "s1",
      "p1",
      item,
      item.json,
      item.html
    );

    section.json[0].attributes.style.value.padding = "0";

    expect(section.defaultJson[0].attributes.style.value.padding).toBe(
      "20px 40px"
    );
  });
});
