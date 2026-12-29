import { mount } from "@vue/test-utils";
import { readViewStyle } from "@/composables/canvas/elements/view-styles";
import { nextTick, reactive } from "vue";
// jest.mock calls below are hoisted above these imports.
import WidthStyle from "@/components/canvas/panel/styles/layout/WidthStyle.vue";

// The Width group for a child of a Layout container. The real panel components and
// composables run; the vuex store is faked, and a small Canvas is put in the page, because
// the group reads the child and its flex parent off the Canvas.

type Breakpoint = "desktop" | "mobile";

const mockFake = reactive({
  breakpoint: "desktop" as Breakpoint,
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
        // The saved markup is what the fake Canvas draws.
        return [
          {
            id: "component-1",
            json: [mockFake.focusedElement],
            html: globalThis.document.body.innerHTML,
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
jest.mock("@/composables/canvas/duplicate", () => ({
  duplicateElements: () => ({}),
}));
jest.mock("@/composables/canvas/elements/el_drag_and_drop", () => ({
  elementsDragAndDrop: () => ({}),
}));

const child = (id = "cta") => ({
  id,
  children: [],
  attributes: { style: { value: {} as Record<string, any> } },
});

/** A Canvas with the child inside a flex parent. */
const canvas = (
  parentStyle: string,
  childStyle = "",
  tag = "div",
  id = "cta"
) => {
  document.body.innerHTML =
    `<div id="workspace-component-item-0"><div class="workspace__component__items__list">` +
    `<div id="row" style="${parentStyle}"><${tag} id="${id}" style="${childStyle}"></${tag}></div>` +
    `</div></div>`;
};

/** What a view shows for a style: mobile follows desktop until it has its own (backlog 13). */
const stored = (prop: string, bp: Breakpoint = mockFake.breakpoint) =>
  readViewStyle(mockFake.focusedElement.attributes.style.value[prop], bp);

/** Draws the stored styles on the Canvas, as the canvas's update_dom does after a change. */
const redraw = (id = "cta") => {
  const el = document.getElementById(id) as HTMLElement;
  const styles = mockFake.focusedElement.attributes.style.value;
  for (const [prop, value] of Object.entries<any>(styles))
    el.style.setProperty(
      prop,
      value[mockFake.breakpoint] ?? value.desktop ?? ""
    );
};

const settle = async () => {
  await nextTick();
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  await nextTick();
};

const render = async () => {
  const wrapper = mount(WidthStyle, { attachTo: document.body });
  await settle();
  return wrapper;
};

/** What the width field shows: a word for Fill / Fit / Custom, the px for Fixed. */
const shown = (wrapper: any) =>
  (wrapper.get('input[aria-label="Width"]').element as HTMLInputElement).value;

const choose = async (wrapper: any, name: string) => {
  await wrapper.get('button[aria-label="Width options"]').trigger("click");
  await wrapper
    .get(`[role="menuitemradio"][aria-label="${name}"]`)
    .trigger("click");
  await settle();
};

beforeAll(() => {
  // jsdom has no CSS.escape, which the Canvas lookup uses.
  (globalThis as any).CSS = { escape: (s: string) => s };
});

beforeEach(() => {
  mockFake.breakpoint = "desktop";
  mockFake.undoStack = [];
  mockFake.focusedElement = child();
  canvas("display:flex; flex-direction:row;");
});

describe("Width group", () => {
  it("shows for a child of a Layout container", async () => {
    const wrapper = await render();
    expect(wrapper.text()).toContain("Width");
    expect(shown(wrapper)).toBe("Fit");
  });

  it("stays hidden when the parent isn't a Layout container", async () => {
    canvas("display:block;");
    const wrapper = await render();
    expect(wrapper.find(".width__style").exists()).toBe(false);
  });

  it("stays hidden for an image, which sizes itself in Media", async () => {
    canvas("display:flex;", "", "img");
    const wrapper = await render();
    expect(wrapper.find(".width__style").exists()).toBe(false);
  });

  it("Fill writes the row version on desktop, which mobile follows, in one undo step", async () => {
    const wrapper = await render();
    await choose(wrapper, "Fill");
    expect(stored("flex", "desktop")).toBe("1 1 0px");
    expect(stored("max-width", "desktop")).toBe("none");
    // Mobile has no width of its own, so it follows desktop.
    expect(stored("flex", "mobile")).toBe("1 1 0px");
    expect(mockFake.undoStack).toHaveLength(5);
    expect(new Set(mockFake.undoStack.map((a) => a.group)).size).toBe(1);
    expect(mockFake.undoStack.every((a) => a.breakpoint === "desktop")).toBe(
      true
    );
  });

  it("Fill in a column stretches the child across it", async () => {
    canvas("display:flex; flex-direction:column; align-items:center;");
    const wrapper = await render();
    await choose(wrapper, "Fill");
    expect(stored("align-self")).toBe("stretch");
    expect(stored("flex")).toBe("0 0 auto");
  });

  it("typing a number makes it Fixed at that width", async () => {
    const wrapper = await render();
    const input = wrapper.get('input[aria-label="Width"]');
    await input.setValue("180");
    await input.trigger("change");
    redraw();
    mockFake.focusedElement = { ...mockFake.focusedElement };
    await settle();
    expect(stored("width")).toBe("180px");
    expect(stored("flex")).toBe("0 0 auto");
    // A Fixed width shows its number, set, with its unit.
    expect(shown(wrapper)).toBe("180");
    expect(wrapper.find(".width__field.set").exists()).toBe(true);
    // The field says it; no extra sentence.
    expect(wrapper.find(".width__says").exists()).toBe(false);
  });

  it("shows the px in place of the word while it's being typed in", async () => {
    const wrapper = await render();
    const input = wrapper.get('input[aria-label="Width"]');
    expect(shown(wrapper)).toBe("Fit");
    await input.trigger("focus");
    expect(shown(wrapper)).toMatch(/^\d+$/);
    await input.trigger("blur");
    expect(shown(wrapper)).toBe("Fit");
  });

  it("ignores a width that isn't a number", async () => {
    const wrapper = await render();
    const input = wrapper.get('input[aria-label="Width"]');
    await input.setValue("wide");
    await input.trigger("change");
    expect(mockFake.undoStack).toHaveLength(0);
  });

  it("writes only on the mobile breakpoint when editing mobile", async () => {
    mockFake.breakpoint = "mobile";
    const wrapper = await render();
    await choose(wrapper, "Fill");
    expect(stored("flex", "mobile")).toBe("1 1 0px");
    expect(stored("flex", "desktop")).toBe("");
  });

  it("undo puts back a width the component sets in its markup", async () => {
    // Not stored, only drawn from the markup, as on Sections synced before sizing was stored.
    canvas("display:flex;", "flex:1 1 33.333%;");
    const wrapper = await render();
    await choose(wrapper, "Fixed");
    const flex = mockFake.undoStack.find((a) => a.modifier === "flex");
    expect(flex.previousValue).toBe("1 1 33.333%");
    // Mobile has no width of its own, so it follows desktop's new one.
    expect(stored("flex", "mobile")).toBe(stored("flex", "desktop"));
  });

  it("shows a component's own sizing as Custom, in plain words", async () => {
    canvas("display:flex;", "flex:1 1 33.333%; max-width:33.333%;");
    const wrapper = await render();
    expect(shown(wrapper)).toBe("Custom");
    const note = wrapper.get(".width__says");
    expect(note.text()).toBe("Set by the component to a third of the width.");
    // The CSS stays out of the sentence, in a tooltip for whoever needs it.
    expect(note.attributes("title")).toBe(
      "flex: 1 1 33.333%; max-width: 33.333%"
    );
  });

  it("describes each choice in words that follow the parent's direction", async () => {
    const wrapper = await render();
    await wrapper.get('button[aria-label="Width options"]').trigger("click");
    expect(wrapper.text()).toContain("Stretch into the space left in the row");
    canvas("display:flex; flex-direction:column;");
    const column = await render();
    await column.get('button[aria-label="Width options"]').trigger("click");
    expect(column.text()).toContain("Stretch across the column");
  });
});
