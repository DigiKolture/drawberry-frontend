import { mount } from "@vue/test-utils";
import { readViewStyle } from "@/composables/canvas/elements/view-styles";
import { nextTick, reactive } from "vue";
// jest.mock calls below are hoisted above these imports.
import EdgeToEdgeStyle from "@/components/canvas/panel/styles/layout/EdgeToEdgeStyle.vue";
import {
  canGoEdgeToEdge,
  defaultElement,
  isEdgeToEdge,
  switchOffWrites,
  switchOnWrites,
} from "@/composables/canvas/panel/edge-to-edge";

// Edge to edge: an image the library marks fills its Section's width. On drops its wrapper's
// padding (desktop and mobile), squares its corners and widens a 75% image; off puts the
// Section's defaults back.

const both = (desktop: string, mobile = desktop) => ({ desktop, mobile });

const image = (style: Record<string, unknown>, id = "cta7_image") => ({
  id,
  tag: { name: "img" },
  types: ["editable", "edge-to-edge"],
  children: [`${id}Container`],
  attributes: { style: { value: style } },
});
const wrapper = (
  padding: Record<string, string>,
  id = "cta7_imageContainer"
) => ({
  id,
  tag: { name: "div" },
  types: ["editable"],
  children: [],
  attributes: { style: { value: { padding } } },
});

const libraryImage = () =>
  image({
    width: both("75%"),
    "max-width": both("75%"),
    "border-radius": both("16px"),
  });
const libraryWrapper = () => wrapper(both("0 40px", "0 20px"));

describe("which images get the switch", () => {
  it("shows on a marked image with a wrapper", () => {
    expect(canGoEdgeToEdge(libraryImage())).toBe(true);
  });

  it("doesn't show on an unmarked image, such as a grid card's", () => {
    expect(canGoEdgeToEdge({ ...libraryImage(), types: ["editable"] })).toBe(
      false
    );
  });

  it("is on only when the wrapper has no padding on desktop and mobile", () => {
    expect(isEdgeToEdge(wrapper(both("0")))).toBe(true);
    expect(isEdgeToEdge(wrapper(both("0px 0 0px")))).toBe(true);
    expect(isEdgeToEdge(wrapper(both("0", "0 20px")))).toBe(false);
    expect(isEdgeToEdge(libraryWrapper())).toBe(false);
  });
});

describe("turning it on", () => {
  it("drops the padding on both breakpoints, squares the corners, widens a 75% image", () => {
    expect(switchOnWrites(libraryImage(), libraryWrapper())).toEqual([
      {
        target: "wrapper",
        style: "padding",
        value: "0",
        breakpoint: "desktop",
      },
      { target: "wrapper", style: "padding", value: "0", breakpoint: "mobile" },
      { target: "image", style: "border-radius", value: "0px" },
      { target: "image", style: "width", value: "100%", breakpoint: "desktop" },
      { target: "image", style: "width", value: "100%", breakpoint: "mobile" },
      {
        target: "image",
        style: "max-width",
        value: "100%",
        breakpoint: "desktop",
      },
      {
        target: "image",
        style: "max-width",
        value: "100%",
        breakpoint: "mobile",
      },
    ]);
  });

  it("leaves out what's already right: square corners, full width", () => {
    const img = image({ width: both("100%"), "border-radius": both("0px") });
    expect(switchOnWrites(img, libraryWrapper())).toEqual([
      {
        target: "wrapper",
        style: "padding",
        value: "0",
        breakpoint: "desktop",
      },
      { target: "wrapper", style: "padding", value: "0", breakpoint: "mobile" },
    ]);
  });
});

describe("turning it off", () => {
  it("puts back the default padding, corners and width", () => {
    const img = image({
      width: both("100%"),
      "max-width": both("100%"),
      "border-radius": both("0px"),
    });
    const writes = switchOffWrites(img, wrapper(both("0")), {
      image: libraryImage(),
      wrapper: libraryWrapper(),
    });
    expect(writes).toEqual([
      {
        target: "wrapper",
        style: "padding",
        value: "0 40px",
        breakpoint: "desktop",
      },
      {
        target: "wrapper",
        style: "padding",
        value: "0 20px",
        breakpoint: "mobile",
      },
      { target: "image", style: "border-radius", value: "16px" },
      { target: "image", style: "width", value: "75%", breakpoint: "desktop" },
      { target: "image", style: "width", value: "75%", breakpoint: "mobile" },
      {
        target: "image",
        style: "max-width",
        value: "75%",
        breakpoint: "desktop",
      },
      {
        target: "image",
        style: "max-width",
        value: "75%",
        breakpoint: "mobile",
      },
    ]);
  });

  it("removes the radius when the component has square corners", () => {
    const img = image({ width: both("100%"), "border-radius": both("0px") });
    const writes = switchOffWrites(img, wrapper(both("0")), {
      image: image({ width: both("100%") }),
      wrapper: libraryWrapper(),
    });
    expect(writes).toContainEqual({
      target: "image",
      style: "border-radius",
      value: "",
    });
  });

  it("finds a duplicated image's default by its library id", () => {
    const section = { defaultJson: [libraryImage(), libraryWrapper()] };
    expect(defaultElement(section, "cta7_image_dup_9awf")?.id).toBe(
      "cta7_image"
    );
  });
});

// The switch in the panel, against a fake store.

const mockFake = reactive({
  breakpoint: "desktop",
  image: null as any,
  wrapper: null as any,
  undoStack: [] as any[],
});

jest.mock("@/store", () => ({
  __esModule: true,
  default: {
    getters: {
      get "canvas/breakpoint"() {
        return mockFake.breakpoint;
      },
      get "canvas/focusedElement"() {
        return mockFake.image;
      },
      get "canvas/focusedChildrenElements"() {
        return [mockFake.wrapper];
      },
      get "canvas/focusedIndex"() {
        return 0;
      },
      get "canvas/workspaceComponents"() {
        return [
          {
            id: "component-1",
            json: [mockFake.image, mockFake.wrapper],
            defaultJson: [libraryImage(), libraryWrapper()],
          },
        ];
      },
      get "history/undoStack"() {
        return mockFake.undoStack;
      },
      get "history/redoStack"() {
        return [];
      },
      get "canvas/style"() {
        return {};
      },
    },
    commit: (type: string, payload: unknown) => {
      if (type === "history/SET_UNDO_STACK")
        mockFake.undoStack = payload as any[];
    },
    dispatch: () => Promise.resolve(),
  },
}));

// See card-styles.spec.ts: these load in an import cycle Jest can't follow.
jest.mock("@/composables/canvas/duplicate", () => ({
  duplicateElements: () => ({}),
}));
jest.mock("@/composables/canvas/elements/el_drag_and_drop", () => ({
  elementsDragAndDrop: () => ({}),
}));

/** What each view shows (mobile follows desktop until it has its own value, backlog 13). */
const style = (el: any, name: string) => {
  const stored = el.attributes.style.value[name];
  return {
    desktop: readViewStyle(stored, "desktop"),
    mobile: readViewStyle(stored, "mobile"),
  };
};

describe("the switch", () => {
  beforeEach(() => {
    mockFake.breakpoint = "desktop";
    mockFake.undoStack = [];
    mockFake.image = reactive(libraryImage());
    mockFake.wrapper = reactive(libraryWrapper());
  });

  it("turns on for desktop and mobile at once, as one undo step", async () => {
    const view = mount(EdgeToEdgeStyle);
    const button = view.get('[role="switch"]');
    expect(button.attributes("aria-checked")).toBe("false");

    await button.trigger("click");
    await nextTick();

    expect(style(mockFake.wrapper, "padding")).toEqual(both("0"));
    expect(style(mockFake.image, "border-radius")).toEqual(both("0px"));
    expect(style(mockFake.image, "width")).toEqual(both("100%"));
    expect(button.attributes("aria-checked")).toBe("true");
    const groups = new Set(mockFake.undoStack.map((step) => step.group));
    expect(groups.size).toBe(1);
    // Desktop and mobile are each kept, so undo puts both back.
    const padding = mockFake.undoStack.filter(
      (step) => step.modifier === "padding"
    );
    expect(
      padding.map((step) => [step.breakpoint, step.previousValue])
    ).toEqual([
      ["desktop", "0 40px"],
      ["mobile", "0 20px"],
    ]);
  });

  it("turns off back to the Section's defaults", async () => {
    mockFake.wrapper = reactive(wrapper(both("0")));
    mockFake.image = reactive(
      image({
        width: both("100%"),
        "max-width": both("100%"),
        "border-radius": both("0px"),
      })
    );
    const view = mount(EdgeToEdgeStyle);
    await view.get('[role="switch"]').trigger("click");
    await nextTick();

    expect(style(mockFake.wrapper, "padding")).toEqual(
      both("0 40px", "0 20px")
    );
    expect(style(mockFake.image, "border-radius")).toEqual(both("16px"));
    expect(style(mockFake.image, "max-width")).toEqual(both("75%"));
  });

  it("writes mobile values while editing mobile, too", async () => {
    mockFake.breakpoint = "mobile";
    const view = mount(EdgeToEdgeStyle);
    await view.get('[role="switch"]').trigger("click");
    expect(style(mockFake.wrapper, "padding")).toEqual(both("0"));
  });
});
