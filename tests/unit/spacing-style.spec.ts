import { mount } from "@vue/test-utils";
import { nextTick, reactive } from "vue";
// jest.mock calls below are hoisted above these imports.
import SpacingStyle from "@/components/canvas/panel/styles/spacing/SpacingStyle.vue";

// The Spacing control: Inner edits an element's padding, Outer its top and bottom margins.
// Pick a side in the box (or the middle for all sides), then set it below.

const mockFake = reactive({
  breakpoint: "desktop",
  focusedElement: null as any,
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
        return mockFake.focusedElement;
      },
      get "canvas/focusedChildrenElements"() {
        return [];
      },
      get "canvas/focusedIndex"() {
        return 0;
      },
      get "canvas/workspaceComponents"() {
        return [{ id: "component-1", json: [mockFake.focusedElement] }];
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
jest.mock("@/components/icon/BaseIcon.vue", () => ({
  name: "BaseIcon",
  props: ["icon"],
  template: "<svg />",
}));

const element = (style: Record<string, unknown>) => ({
  id: "el-1",
  children: [],
  attributes: { style: { value: style } },
});

const spacing = (props: Record<string, unknown>) =>
  mount(SpacingStyle, { props });

const sideText = (wrapper: ReturnType<typeof spacing>, name: string) =>
  wrapper.get(`[aria-label="${name}"]`).text();

const setNumber = async (
  wrapper: ReturnType<typeof spacing>,
  value: string
) => {
  const input = wrapper.get(".panel__number__value input");
  await input.setValue(value);
  await nextTick();
};

beforeEach(() => {
  mockFake.breakpoint = "desktop";
  mockFake.undoStack = [];
});

describe("inner spacing (padding)", () => {
  beforeEach(() => {
    mockFake.focusedElement = element({
      padding: { desktop: "30px 40px 40px", mobile: "10px" },
    });
  });

  it("shows each side's padding; with only padding there's no Inner/Outer switch", () => {
    const wrapper = spacing({ hasPadding: true });
    expect(sideText(wrapper, "Top")).toBe("30");
    expect(sideText(wrapper, "Right")).toBe("40");
    expect(sideText(wrapper, "Bottom")).toBe("40");
    expect(sideText(wrapper, "Left")).toBe("40");
    // Sides differ, so the middle has no single value and the top side is picked.
    expect(sideText(wrapper, "All sides")).toBe("–");
    expect(wrapper.find(".panel__segmented").exists()).toBe(false);
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space between this element's edge and its content, on the top."
    );
  });

  it("sets just the picked side", async () => {
    const wrapper = spacing({ hasPadding: true });
    await wrapper.get('[aria-label="Left"]').trigger("click");
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space between this element's edge and its content, on the left."
    );
    await setNumber(wrapper, "12");
    expect(mockFake.focusedElement.attributes.style.value.padding.desktop).toBe(
      "30px 40px 40px 12px"
    );
    // The mobile value is its own.
    expect(mockFake.focusedElement.attributes.style.value.padding.mobile).toBe(
      "10px"
    );
  });

  it("an image's wrapper says its padding is the space around the image", async () => {
    const wrapper = spacing({ hasPadding: true, isImage: true });
    expect(wrapper.find(".panel__segmented").exists()).toBe(false);
    await wrapper.get('[aria-label="All sides"]').trigger("click");
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space around the image, on all sides."
    );
    await wrapper.get('[aria-label="Left"]').trigger("click");
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space around the image, on the left."
    );
  });

  it("sets every side from the middle", async () => {
    const wrapper = spacing({ hasPadding: true });
    await wrapper.get('[aria-label="All sides"]').trigger("click");
    await setNumber(wrapper, "8");
    expect(mockFake.focusedElement.attributes.style.value.padding.desktop).toBe(
      "8px 8px 8px 8px"
    );
    expect(sideText(wrapper, "All sides")).toBe("8");
  });
});

describe("outer spacing (margins)", () => {
  beforeEach(() => {
    mockFake.focusedElement = element({
      "margin-top": { desktop: "15px", mobile: "15px" },
    });
  });

  it("only offers top and bottom, with no Inner/Outer switch", () => {
    const wrapper = spacing({ hasMargin: true });
    expect(wrapper.find(".panel__segmented").exists()).toBe(false);
    expect(sideText(wrapper, "Top")).toBe("15");
    expect(sideText(wrapper, "Bottom")).toBe("0");
    for (const side of ["Left", "Right"]) {
      expect(sideText(wrapper, side)).toBe("–");
      expect(
        wrapper.get(`[aria-label="${side}"]`).attributes("aria-disabled")
      ).toBeDefined();
    }
  });

  it("an image's helper text says it's the space around the image", async () => {
    const wrapper = spacing({ hasMargin: true, isImage: true });
    await wrapper.get('[aria-label="All sides"]').trigger("click");
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space above and below the image."
    );
    await wrapper.get('[aria-label="Bottom"]').trigger("click");
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space below the image."
    );
  });

  it("sets top and bottom together as one undo step", async () => {
    const wrapper = spacing({ hasMargin: true });
    await wrapper.get('[aria-label="All sides"]').trigger("click");
    await setNumber(wrapper, "20");
    const style = mockFake.focusedElement.attributes.style.value;
    expect(style["margin-top"].desktop).toBe("20px");
    expect(style["margin-bottom"].desktop).toBe("20px");
    const groups = new Set(mockFake.undoStack.map((action) => action.group));
    expect(mockFake.undoStack).toHaveLength(2);
    expect(groups.size).toBe(1);
  });
});

describe("both kinds of spacing", () => {
  it("switches between padding and margin", async () => {
    mockFake.focusedElement = element({
      padding: { desktop: "4px", mobile: "4px" },
      "margin-top": { desktop: "6px", mobile: "6px" },
      "margin-bottom": { desktop: "6px", mobile: "6px" },
    });
    const wrapper = spacing({ hasPadding: true, hasMargin: true });
    expect(sideText(wrapper, "All sides")).toBe("4");
    await wrapper.findAll(".panel__segmented button")[1].trigger("click");
    expect(sideText(wrapper, "All sides")).toBe("6");
    expect(wrapper.get(".spacing__description").text()).toBe(
      "Space above and below this element."
    );
  });
});
