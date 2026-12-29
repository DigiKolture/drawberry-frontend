import { mount } from "@vue/test-utils";
import { reactive } from "vue";
// jest.mock calls below are hoisted above these imports.
import BorderRadiusStyle from "@/components/canvas/panel/styles/BorderRadiusStyle.vue";
import ShadowStyle from "@/components/canvas/panel/styles/ShadowStyle.vue";
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";

// Card layouts give a section a corner radius and a shadow, stored as one plain value for
// every breakpoint (not `{ desktop, mobile }`). The panel must read and edit those values.

type Breakpoint = "desktop" | "mobile";

const mockFake = reactive({
  breakpoint: "desktop" as Breakpoint,
  focusedElement: null as any,
  undoStack: [] as any[],
  dispatched: [] as string[],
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
    dispatch: (type: string) => {
      mockFake.dispatched.push(type);
      return Promise.resolve();
    },
  },
}));

// Undo history imports the duplicate and drag-and-drop composables, which call `history()` /
// `focus()` at module load inside an import cycle. Webpack's ES module hoisting copes; Jest's
// CommonJS transform can't load them. The panel never records those action types, so they're
// stubbed out.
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
jest.mock("@/components/canvas/panel/ColorPickerStyle.vue", () => ({
  name: "ColorPickerStyle",
  props: ["modelValue", "type", "title"],
  template: "<div />",
}));

const card = () => ({
  id: "card_background",
  children: [],
  attributes: {
    style: {
      value: {
        "border-radius": "12px",
        "box-shadow": "0 4px 8px 0 rgba(0, 0, 0, 0.2)",
      },
    },
  },
});

beforeEach(() => {
  mockFake.breakpoint = "desktop";
  mockFake.focusedElement = card();
  mockFake.undoStack = [];
});

const field = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.get(`input[aria-label="${label}"]`).element as HTMLInputElement;

describe("reading a stored style", () => {
  it.each([
    [{ desktop: "4px", mobile: "2px" }, "mobile", "2px"],
    ["8px", "mobile", "8px"],
    ["", "desktop", ""],
    [undefined, "desktop", undefined],
  ])("%p at %p reads %p", (stored, bp, expected) => {
    expect(styleValueAt(stored, bp)).toBe(expected);
  });
});

describe("card corner radius and shadow", () => {
  it.each(["desktop", "mobile"] as Breakpoint[])(
    "shows the card's corner radius on %p",
    (bp) => {
      mockFake.breakpoint = bp;
      expect(field(mount(BorderRadiusStyle), "Corner radius").value).toBe("12");
    }
  );

  it("shows the card's shadow", () => {
    const wrapper = mount(ShadowStyle);
    expect(field(wrapper, "Shadow Y offset").value).toBe("4");
    expect(field(wrapper, "Shadow blur").value).toBe("8");
  });

  it("changes the corner radius on every breakpoint", async () => {
    const wrapper = mount(BorderRadiusStyle);
    await wrapper
      .get('input[aria-label="Corner radius"]')
      .trigger("keydown", { key: "ArrowUp" });
    // One value for both views: stored on desktop, which mobile reads.
    const stored =
      mockFake.focusedElement.attributes.style.value["border-radius"];
    expect(styleValueAt(stored, "desktop")).toBe("13px");
    expect(styleValueAt(stored, "mobile")).toBe("13px");
  });
});
