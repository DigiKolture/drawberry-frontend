import { mount } from "@vue/test-utils";
import { nextTick, reactive } from "vue";
// jest.mock calls below are hoisted above these imports.
import FontStyle from "@/components/canvas/panel/styles/FontStyle.vue";

// Picking a font resets the weight, which the new font may not have. The font is one value
// for both views, so the reset has to reach both too, though weight can differ on mobile.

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
      get "canvas/googleFonts"() {
        return [
          { family: "Inter", category: "sans-serif", variants: ["700"] },
          { family: "Lora", category: "serif", variants: ["regular"] },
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
jest.mock("@/components/brand-kit/FontPicker.vue", () => ({
  name: "FontPicker",
  props: ["modelValue"],
  emits: ["update:modelValue"],
  template: `<button @click="$emit('update:modelValue', 'Lora')" />`,
}));

describe("picking a font", () => {
  it.each(["desktop", "mobile"])(
    "on %s changes the font and resets the weight on both views",
    async (view) => {
      mockFake.breakpoint = view;
      mockFake.undoStack = [];
      mockFake.focusedElement = {
        id: "el-1",
        children: [],
        attributes: {
          style: {
            value: {
              "font-family": { desktop: "'Inter', sans-serif" },
              "font-weight": { desktop: "700", mobile: "500" },
            },
          },
        },
      };

      await mount(FontStyle).get("button").trigger("click");
      await nextTick();

      expect(mockFake.focusedElement.attributes.style.value).toEqual({
        "font-family": { desktop: "'Lora', serif" },
        "font-weight": { desktop: "400" },
      });
    }
  );
});
