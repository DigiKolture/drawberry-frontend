import { mount } from "@vue/test-utils";
import { readViewStyle } from "@/composables/canvas/elements/view-styles";
import { reactive } from "vue";
// jest.mock calls below are hoisted above these imports.
import FlexLayoutStyle from "@/components/canvas/panel/styles/layout/FlexLayoutStyle.vue";

// Seam 1 — the Flex layout group in the panel's Layout tab. The real panel components and
// composables run; only the vuex store is faked, holding one focused element.

type Breakpoint = "desktop" | "mobile";
type StyleMap = Record<string, Record<Breakpoint, string>>;

const mockFake = reactive({
  breakpoint: "desktop" as Breakpoint,
  focusedElement: null as any,
  undoStack: [] as any[],
  dispatched: [] as string[],
  html: "",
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
        return [
          {
            id: "component-1",
            json: [mockFake.focusedElement],
            html: mockFake.html,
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

const both = (desktop: string, mobile = desktop) => ({ desktop, mobile });

const layoutContainer = (styles: Partial<StyleMap> = {}) => ({
  id: "header_row",
  children: [],
  attributes: {
    style: {
      value: {
        display: both("flex"),
        "flex-direction": both("row"),
        gap: both("20px"),
        "justify-content": both("flex-start"),
        "align-items": both("flex-start"),
        ...styles,
      },
    },
  },
});

/** What a view shows for a style: mobile follows desktop until it has its own (backlog 13). */
const stored = (prop: string, bp: Breakpoint = mockFake.breakpoint) =>
  readViewStyle(mockFake.focusedElement.attributes.style.value[prop], bp);

const render = () => mount(FlexLayoutStyle);

beforeEach(() => {
  mockFake.breakpoint = "desktop";
  mockFake.undoStack = [];
  mockFake.dispatched = [];
  mockFake.html = "";
  mockFake.focusedElement = layoutContainer();
});

describe("Flex layout group", () => {
  it("shows for a Layout container", () => {
    const wrapper = render();
    expect(wrapper.text()).toContain("Flex layout");
  });

  it("stays hidden for an element that isn't a Layout container", () => {
    mockFake.focusedElement = layoutContainer({ display: both("block") });
    const wrapper = render();
    expect(wrapper.text()).not.toContain("Flex layout");
  });

  it("stacks the container's items on the breakpoint being edited", async () => {
    const wrapper = render();
    await wrapper.get('[aria-label="Vertical"]').trigger("click");
    expect(stored("flex-direction", "desktop")).toBe("column");
    expect(stored("flex-direction", "mobile")).toBe("row");
  });

  it("records one undo step per change", async () => {
    const wrapper = render();
    await wrapper.get('[aria-label="Vertical"]').trigger("click");
    expect(mockFake.undoStack).toHaveLength(1);
    expect(mockFake.undoStack[0]).toMatchObject({
      modifier: "flex-direction",
      previousValue: "row",
      value: "column",
      breakpoint: "desktop",
    });
  });

  it("shows which direction is active", async () => {
    mockFake.focusedElement = layoutContainer({
      "flex-direction": both("column"),
    });
    const wrapper = render();
    expect(
      wrapper.get('[aria-label="Vertical"]').attributes("aria-pressed")
    ).toBe("true");
    expect(
      wrapper.get('[aria-label="Horizontal"]').attributes("aria-pressed")
    ).toBe("false");
  });

  it("shows the container's current gap in pixels", () => {
    const wrapper = render();
    const gap = wrapper.get('input[aria-label="Gap"]')
      .element as HTMLInputElement;
    expect(gap.value).toBe("20");
    expect(wrapper.text()).toContain("PX");
  });

  it("reads a missing or 'normal' gap as 0", () => {
    mockFake.focusedElement = layoutContainer({ gap: both("normal") });
    const wrapper = render();
    const gap = wrapper.get('input[aria-label="Gap"]')
      .element as HTMLInputElement;
    expect(gap.value).toBe("0");
  });

  it("undo puts back a gap the component sets only in its markup", async () => {
    const container = layoutContainer();
    delete (container.attributes.style.value as any).gap;
    mockFake.focusedElement = container;
    mockFake.html =
      '<div id="header_row" style="display:flex; gap:12px;"></div>';
    const wrapper = render();
    const gap = wrapper.get('input[aria-label="Gap"]');
    await gap.setValue("32");
    await gap.trigger("change");
    expect(mockFake.undoStack[0].previousValue).toBe("12px");
    // Mobile has no gap of its own, so it follows desktop's new one.
    expect(stored("gap", "mobile")).toBe("32px");
  });

  it("sets the gap in pixels on the breakpoint being edited", async () => {
    const wrapper = render();
    const gap = wrapper.get('input[aria-label="Gap"]');
    await gap.setValue("32");
    await gap.trigger("change");
    expect(stored("gap", "desktop")).toBe("32px");
    expect(stored("gap", "mobile")).toBe("20px");
    expect(mockFake.undoStack).toHaveLength(1);
  });

  it.each([
    ["-8", "0px"],
    ["12.6", "13px"],
    ["", "0px"],
  ])("turns a typed gap of %p into %p", async (typed, expected) => {
    const wrapper = render();
    const gap = wrapper.get('input[aria-label="Gap"]');
    await gap.setValue(typed);
    await gap.trigger("change");
    expect(stored("gap")).toBe(expected);
  });

  describe("alignment grid", () => {
    const ROWS = ["top", "middle", "bottom"];
    const COLS = ["left", "center", "right"];
    const litSquares = (wrapper: ReturnType<typeof render>) =>
      ROWS.flatMap((row) =>
        COLS.filter(
          (col) =>
            wrapper
              .get(`[aria-label="Align ${row} ${col}"]`)
              .attributes("aria-pressed") === "true"
        ).map((col) => `${row} ${col}`)
      );

    it("lights the square where a side-by-side container's items sit", () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("flex-end"),
        "align-items": both("center"),
      });
      expect(litSquares(render())).toEqual(["middle right"]);
    });

    it("lights the square where a stacked container's items sit", () => {
      mockFake.focusedElement = layoutContainer({
        "flex-direction": both("column"),
        "justify-content": both("center"),
        "align-items": both("flex-end"),
      });
      expect(litSquares(render())).toEqual(["middle right"]);
    });

    it("moves a side-by-side container's items to the clicked square", async () => {
      const wrapper = render();
      await wrapper.get('[aria-label="Align bottom center"]').trigger("click");
      expect(stored("justify-content")).toBe("center");
      expect(stored("align-items")).toBe("flex-end");
    });

    it("moves a stacked container's items to the clicked square", async () => {
      mockFake.focusedElement = layoutContainer({
        "flex-direction": both("column"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Align top right"]').trigger("click");
      expect(stored("justify-content")).toBe("flex-start");
      expect(stored("align-items")).toBe("flex-end");
    });

    // Expected values come from the spec: columns are left→right, rows top→bottom; side by
    // side maps columns to justify-content, stacked maps rows to it.
    const START = "flex-start";
    const MID = "center";
    const END = "flex-end";
    it.each([
      ["row", "top left", START, START],
      ["row", "top center", MID, START],
      ["row", "top right", END, START],
      ["row", "middle left", START, MID],
      ["row", "middle center", MID, MID],
      ["row", "middle right", END, MID],
      ["row", "bottom left", START, END],
      ["row", "bottom center", MID, END],
      ["row", "bottom right", END, END],
      ["column", "top left", START, START],
      ["column", "top center", START, MID],
      ["column", "top right", START, END],
      ["column", "middle left", MID, START],
      ["column", "middle center", MID, MID],
      ["column", "middle right", MID, END],
      ["column", "bottom left", END, START],
      ["column", "bottom center", END, MID],
      ["column", "bottom right", END, END],
    ])(
      "%s container: clicking %s sets justify-content %s and align-items %s, and lights it",
      async (direction, square, justify, align) => {
        mockFake.focusedElement = layoutContainer({
          "flex-direction": both(direction),
          "justify-content": both("space-around"),
          "align-items": both("stretch"),
        });
        const wrapper = render();
        await wrapper.get(`[aria-label="Align ${square}"]`).trigger("click");
        expect(stored("justify-content")).toBe(justify);
        expect(stored("align-items")).toBe(align);
        expect(litSquares(wrapper)).toEqual([square]);
      }
    );

    it("changes only the breakpoint being edited", async () => {
      const wrapper = render();
      await wrapper.get('[aria-label="Align bottom right"]').trigger("click");
      expect(stored("justify-content", "mobile")).toBe("flex-start");
      expect(stored("align-items", "mobile")).toBe("flex-start");
    });

    it("keeps the alignment when the direction changes", async () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("center"),
        "align-items": both("flex-end"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Vertical"]').trigger("click");
      expect(stored("justify-content")).toBe("center");
      expect(stored("align-items")).toBe("flex-end");
      expect(litSquares(wrapper)).toEqual(["middle right"]);
    });
  });

  // Auto gap is Figma's name for space-between: the items spread edge to edge.
  describe("Auto gap", () => {
    const pressed = (wrapper: ReturnType<typeof render>, label: string) =>
      wrapper.get(`[aria-label="${label}"]`).attributes("aria-pressed");
    const checked = (wrapper: ReturnType<typeof render>, label: string) =>
      wrapper.get(`[aria-label="${label}"]`).attributes("aria-checked");
    const gapInput = (wrapper: ReturnType<typeof render>) =>
      wrapper.get('input[aria-label="Gap"]').element as HTMLInputElement;

    it("opens the gap options from the field", async () => {
      const wrapper = render();
      const toggle = wrapper.get('[aria-label="Gap options"]');
      expect(toggle.attributes("aria-expanded")).toBe("false");
      await toggle.trigger("click");
      expect(toggle.attributes("aria-expanded")).toBe("true");
    });

    it("spreads the items edge to edge", async () => {
      const wrapper = render();
      await wrapper.get('[aria-label="Auto gap"]').trigger("click");
      expect(stored("justify-content")).toBe("space-between");
      expect(stored("align-items")).toBe("flex-start");
      expect(checked(wrapper, "Auto gap")).toBe("true");
      expect(checked(wrapper, "Fixed gap")).toBe("false");
      expect(gapInput(wrapper).value).toBe("Auto");
    });

    it("turns on Auto when 'auto' is typed", async () => {
      const wrapper = render();
      const gap = wrapper.get('input[aria-label="Gap"]');
      await gap.setValue("auto");
      await gap.trigger("change");
      expect(stored("justify-content")).toBe("space-between");
    });

    it("lights the whole line the spread items sit on", () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("space-between"),
        "align-items": both("center"),
      });
      const wrapper = render();
      expect(pressed(wrapper, "Align middle left")).toBe("true");
      expect(pressed(wrapper, "Align middle center")).toBe("true");
      expect(pressed(wrapper, "Align middle right")).toBe("true");
      expect(pressed(wrapper, "Align top left")).toBe("false");
    });

    it("keeps items spread when a square is clicked, moving only the other axis", async () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("space-between"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Align bottom left"]').trigger("click");
      expect(stored("justify-content")).toBe("space-between");
      expect(stored("align-items")).toBe("flex-end");
    });

    it("goes back to a fixed gap with the items at the start", async () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("space-between"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Fixed gap"]').trigger("click");
      expect(stored("justify-content")).toBe("flex-start");
      expect(gapInput(wrapper).value).toBe("20");
    });

    it("puts the items back where they were before Auto", async () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("center"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Auto gap"]').trigger("click");
      await wrapper.get('[aria-label="Fixed gap"]').trigger("click");
      expect(stored("justify-content")).toBe("center");
    });

    it("leaves Auto when a gap is typed, in one undo step", async () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("space-between"),
      });
      const wrapper = render();
      const gap = wrapper.get('input[aria-label="Gap"]');
      await gap.setValue("12");
      await gap.trigger("change");
      expect(stored("justify-content")).toBe("flex-start");
      expect(stored("gap")).toBe("12px");
      const groups = new Set(mockFake.undoStack.map((action) => action.group));
      expect(groups.size).toBe(1);
    });

    it("doesn't claim Fixed or Auto for a distribution it can't show", () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("space-around"),
      });
      const wrapper = render();
      expect(checked(wrapper, "Auto gap")).toBe("false");
      expect(wrapper.text()).toContain("Equal space around each item.");
    });
  });

  describe("gap keys", () => {
    it.each([
      [{ key: "ArrowUp" }, "21px"],
      [{ key: "ArrowDown" }, "19px"],
      [{ key: "ArrowUp", shiftKey: true }, "30px"],
      [{ key: "ArrowDown", shiftKey: true }, "10px"],
    ])("%p changes the gap to %p", async (keys, expected) => {
      const wrapper = render();
      await wrapper.get('input[aria-label="Gap"]').trigger("keydown", keys);
      expect(stored("gap")).toBe(expected);
    });

    it("never goes below 0", async () => {
      mockFake.focusedElement = layoutContainer({ gap: both("4px") });
      const wrapper = render();
      await wrapper
        .get('input[aria-label="Gap"]')
        .trigger("keydown", { key: "ArrowDown", shiftKey: true });
      expect(stored("gap")).toBe("0px");
    });
  });

  describe("breakpoint badge", () => {
    it("says when mobile is being edited", async () => {
      const wrapper = render();
      expect(wrapper.find(".panel__style__badge").exists()).toBe(false);
      mockFake.breakpoint = "mobile";
      await wrapper.vm.$nextTick();
      expect(wrapper.get(".panel__style__badge").text()).toBe("Mobile");
    });
  });

  describe("what the grid can't show", () => {
    it("says it in grey, plain words, not as orange CSS", () => {
      mockFake.focusedElement = layoutContainer({
        "align-items": both("stretch"),
      });
      const note = render().get(".flex__layout__note");
      expect(note.text()).toBe("Items stretch to the same height.");
      expect(note.text()).not.toContain("align-items");
    });

    it("says nothing when the grid shows the alignment", () => {
      mockFake.focusedElement = layoutContainer({
        "align-items": both("center"),
        "justify-content": both("center"),
      });
      expect(render().find(".flex__layout__note").exists()).toBe(false);
    });
  });

  it("says one sentence when both spacing and alignment can't be shown", () => {
    mockFake.focusedElement = layoutContainer({
      "align-items": both("baseline"),
      "justify-content": both("space-around"),
    });
    expect(render().findAll(".flex__layout__note")).toHaveLength(1);
    expect(render().get(".flex__layout__note").text()).toBe(
      "Spaced and aligned in a way the grid can't show."
    );
  });

  describe("custom values", () => {
    it("says when the items use an alignment the grid can't show", () => {
      mockFake.focusedElement = layoutContainer({
        "align-items": both("stretch"),
      });
      const wrapper = render();
      expect(wrapper.text()).toContain("Items stretch to the same height.");
      expect(
        wrapper.findAll('[aria-pressed="true"][aria-label^="Align"]')
      ).toHaveLength(0);
    });

    it("says when the items use a distribution the controls can't show", () => {
      mockFake.focusedElement = layoutContainer({
        "justify-content": both("space-around"),
      });
      expect(render().get(".flex__layout__note").text()).toBe(
        "Equal space around each item."
      );
    });

    it("replaces a custom value with the clicked square", async () => {
      mockFake.focusedElement = layoutContainer({
        "align-items": both("stretch"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Align middle left"]').trigger("click");
      expect(stored("align-items")).toBe("center");
      expect(wrapper.text()).not.toContain("Custom");
    });
  });

  describe("undo", () => {
    // The app's undo, as the header's undo button calls it.
    const undo = () => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { history } = require("@/composables/canvas/history");
      history().undo();
    };

    it("undoes a square click that moved both axes in one step", async () => {
      const wrapper = render();
      await wrapper.get('[aria-label="Align bottom right"]').trigger("click");
      expect(stored("justify-content")).toBe("flex-end");
      expect(stored("align-items")).toBe("flex-end");
      undo();
      await wrapper.vm.$nextTick();
      expect(stored("justify-content")).toBe("flex-start");
      expect(stored("align-items")).toBe("flex-start");
      expect(mockFake.undoStack).toHaveLength(0);
    });

    it("undoes a desktop change without touching mobile", async () => {
      mockFake.focusedElement = layoutContainer({ gap: both("20px", "8px") });
      const wrapper = render();
      const gap = wrapper.get('input[aria-label="Gap"]');
      await gap.setValue("32");
      await gap.trigger("change");
      undo();
      await wrapper.vm.$nextTick();
      expect(stored("gap", "desktop")).toBe("20px");
      expect(stored("gap", "mobile")).toBe("8px");
    });
  });

  describe("Layout tab", () => {
    const layoutTabShows = () => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { panel } = require("@/composables/canvas/panel");
      const { showTab, tabsStyles } = panel();
      return showTab(tabsStyles.layout);
    };

    it("opens for a Layout container, even a component's first element", () => {
      // The fake workspace component's first element is the focused element.
      expect(layoutTabShows()).toBe(true);
    });

    it("stays closed for a first element that isn't a Layout container", () => {
      mockFake.focusedElement = layoutContainer({ display: both("block") });
      expect(layoutTabShows()).toBe(false);
    });
  });

  it("shows the newly selected container's settings", async () => {
    const wrapper = render();
    mockFake.focusedElement = {
      ...layoutContainer({
        gap: both("6px"),
        "flex-direction": both("column"),
      }),
      id: "footer_links",
    };
    await wrapper.vm.$nextTick();
    const gap = wrapper.get('input[aria-label="Gap"]')
      .element as HTMLInputElement;
    expect(gap.value).toBe("6");
    expect(
      wrapper.get('[aria-label="Vertical"]').attributes("aria-pressed")
    ).toBe("true");
  });

  // Most library containers set `display: flex` and leave the rest to CSS, so the stored style
  // has no justify-content, align-items or gap entry at all.
  describe("container with no flex settings stored", () => {
    const bareContainer = (display = both("flex")) => ({
      id: "action_group",
      children: [],
      attributes: { style: { value: { display } } },
    });

    // Vue reports an error thrown in setup as a warning instead of failing the mount.
    let warn: jest.SpyInstance;
    beforeEach(() => {
      warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());
    const vueErrors = () =>
      warn.mock.calls.filter((call) => String(call[0]).includes("Vue warn"));

    it("stays hidden without an error for an element that isn't a Layout container", () => {
      mockFake.focusedElement = bareContainer(both("block"));
      const wrapper = render();
      expect(wrapper.text()).not.toContain("Flex layout");
      expect(vueErrors()).toEqual([]);
    });

    it("shows what the Canvas renders: side by side, no gap, items stretched", () => {
      mockFake.focusedElement = bareContainer();
      const wrapper = render();
      expect(vueErrors()).toEqual([]);
      expect(
        wrapper.get('[aria-label="Horizontal"]').attributes("aria-pressed")
      ).toBe("true");
      const gap = wrapper.get('input[aria-label="Gap"]')
        .element as HTMLInputElement;
      expect(gap.value).toBe("0");
      // No align-items means CSS's "normal": items stretch across, so no square is lit.
      expect(
        wrapper.get('[aria-label="Align top left"]').attributes("aria-pressed")
      ).toBe("false");
      expect(wrapper.text()).toContain("Items stretch to the same height.");
      expect(wrapper.get(".flex__layout__grid").classes()).toContain("row");
    });

    it("adds the alignment when a square is clicked; mobile follows desktop", async () => {
      mockFake.focusedElement = bareContainer();
      const wrapper = render();
      await wrapper.get('[aria-label="Align middle center"]').trigger("click");
      expect(stored("justify-content", "desktop")).toBe("center");
      expect(stored("align-items", "desktop")).toBe("center");
      expect(stored("justify-content", "mobile")).toBe("center");
      expect(stored("align-items", "mobile")).toBe("center");
    });

    it("adds a gap", async () => {
      mockFake.focusedElement = bareContainer();
      const wrapper = render();
      const gap = wrapper.get('input[aria-label="Gap"]');
      await gap.setValue("16");
      await gap.trigger("change");
      expect(stored("gap", "desktop")).toBe("16px");
      expect(stored("gap", "mobile")).toBe("16px");
    });

    it("undoes back to no alignment set", async () => {
      mockFake.focusedElement = bareContainer();
      const wrapper = render();
      await wrapper.get('[aria-label="Align bottom right"]').trigger("click");
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require("@/composables/canvas/history").history().undo();
      await wrapper.vm.$nextTick();
      expect(stored("justify-content", "desktop")).toBe("");
      expect(stored("align-items", "desktop")).toBe("");
      expect(mockFake.undoStack).toHaveLength(0);
    });
  });

  describe("breakpoints", () => {
    const mobileStacked = () =>
      layoutContainer({
        "flex-direction": both("row", "column"),
        gap: both("20px", "8px"),
        "align-items": both("flex-start", "center"),
      });

    it("shows the mobile values when the Canvas switches to mobile", async () => {
      mockFake.focusedElement = mobileStacked();
      const wrapper = render();
      mockFake.breakpoint = "mobile";
      await wrapper.vm.$nextTick();
      const gap = wrapper.get('input[aria-label="Gap"]')
        .element as HTMLInputElement;
      expect(gap.value).toBe("8");
      expect(
        wrapper.get('[aria-label="Vertical"]').attributes("aria-pressed")
      ).toBe("true");
      expect(
        wrapper
          .get('[aria-label="Align top center"]')
          .attributes("aria-pressed")
      ).toBe("true");
    });

    it("edits mobile without touching desktop", async () => {
      mockFake.focusedElement = mobileStacked();
      mockFake.breakpoint = "mobile";
      const wrapper = render();
      await wrapper.get('[aria-label="Align bottom right"]').trigger("click");
      await wrapper.get('[aria-label="Horizontal"]').trigger("click");
      expect(stored("align-items", "mobile")).toBe("flex-end");
      expect(stored("flex-direction", "mobile")).toBe("row");
      expect(stored("align-items", "desktop")).toBe("flex-start");
      expect(stored("justify-content", "desktop")).toBe("flex-start");
      expect(stored("flex-direction", "desktop")).toBe("row");
    });
  });

  describe("wrap", () => {
    const pressed = (wrapper: any, label: string) =>
      wrapper.get(`[aria-label="${label}"]`).attributes("aria-pressed");
    const oneUndoStep = () =>
      expect(
        new Set(mockFake.undoStack.map((action) => action.group)).size
      ).toBe(1);

    it("shows a wrapping row as Wrap", () => {
      mockFake.focusedElement = layoutContainer({ "flex-wrap": both("wrap") });
      const wrapper = render();
      expect(pressed(wrapper, "Wrap")).toBe("true");
      expect(pressed(wrapper, "Horizontal")).toBe("false");
      expect(
        wrapper.get('[aria-label="Wrap"]').attributes("aria-disabled")
      ).not.toBe("true");
    });

    it("turns wrapping on for a row, keeping its direction", async () => {
      mockFake.focusedElement = layoutContainer();
      const wrapper = render();
      await wrapper.get('[aria-label="Wrap"]').trigger("click");
      expect(stored("flex-wrap")).toBe("wrap");
      expect(stored("flex-direction")).toBe("row");
      expect(pressed(wrapper, "Wrap")).toBe("true");
    });

    it("makes a vertical stack a wrapping row in one undo step", async () => {
      mockFake.focusedElement = layoutContainer({
        "flex-direction": both("column"),
      });
      const wrapper = render();
      await wrapper.get('[aria-label="Wrap"]').trigger("click");
      expect(stored("flex-direction")).toBe("row");
      expect(stored("flex-wrap")).toBe("wrap");
      expect(mockFake.undoStack).toHaveLength(2);
      oneUndoStep();
    });

    it("stops wrapping when Vertical or Horizontal is picked", async () => {
      mockFake.focusedElement = layoutContainer({ "flex-wrap": both("wrap") });
      const wrapper = render();
      await wrapper.get('[aria-label="Vertical"]').trigger("click");
      expect(stored("flex-direction")).toBe("column");
      expect(stored("flex-wrap")).toBe("nowrap");
      oneUndoStep();
    });

    it("changes only the breakpoint being edited", async () => {
      mockFake.breakpoint = "mobile";
      mockFake.focusedElement = layoutContainer();
      const wrapper = render();
      await wrapper.get('[aria-label="Wrap"]').trigger("click");
      expect(stored("flex-wrap", "mobile")).toBe("wrap");
      expect(stored("flex-wrap", "desktop")).toBeFalsy();
    });

    // Sections copied before flex-wrap was stored still wrap from their markup.
    it("reads an older Section's wrap from the Canvas when none is stored", () => {
      mockFake.focusedElement = layoutContainer();
      // jsdom has no CSS.escape, which the Canvas lookup uses.
      const hadCSS = "CSS" in globalThis;
      if (!hadCSS) (globalThis as any).CSS = { escape: (id: string) => id };
      document.body.innerHTML = `<div id="workspace-component-item-0"><div id="header_row" style="display:flex;flex-wrap:wrap"></div></div>`;
      const wrapper = render();
      expect(pressed(wrapper, "Wrap")).toBe("true");
      document.body.innerHTML = "";
      if (!hadCSS) delete (globalThis as any).CSS;
    });
  });

  describe("reversed containers", () => {
    it("keeps the reverse when the direction is flipped", async () => {
      mockFake.focusedElement = layoutContainer({
        "flex-direction": both("row-reverse"),
      });
      const wrapper = render();
      expect(
        wrapper.get('[aria-label="Horizontal"]').attributes("aria-pressed")
      ).toBe("true");
      await wrapper.get('[aria-label="Vertical"]').trigger("click");
      expect(stored("flex-direction")).toBe("column-reverse");
      await wrapper.get('[aria-label="Horizontal"]').trigger("click");
      expect(stored("flex-direction")).toBe("row-reverse");
    });
  });

  describe("inline-flex elements", () => {
    const button = (parts: string[]) => ({
      id: "see_more",
      children: Object.fromEntries(parts.map((id, i) => [i, id])),
      attributes: {
        style: {
          value: {
            display: both("inline-flex"),
            "align-items": both("center"),
            gap: both("8px"),
          },
        },
      },
    });

    it("count as a Layout container when they hold two or more parts", () => {
      mockFake.focusedElement = button(["see_more_label", "see_more_icon"]);
      const wrapper = render();
      expect(wrapper.text()).toContain("Flex layout");
      expect(
        (wrapper.get('input[aria-label="Gap"]').element as HTMLInputElement)
          .value
      ).toBe("8");
    });

    it("don't when they hold a single label", () => {
      mockFake.focusedElement = button(["shop_now_label"]);
      expect(render().text()).not.toContain("Flex layout");
    });
  });
});

describe("a Layout container that is also a child", () => {
  const nextFrame = () =>
    new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

  beforeAll(() => {
    // jsdom has no CSS.escape, which the Canvas lookup uses.
    (globalThis as any).CSS = { escape: (s: string) => s };
  });
  afterEach(() => {
    document.body.innerHTML = "";
  });

  /** Puts the container on a fake Canvas, inside a parent with the given display. */
  const onCanvas = (parentDisplay: string) => {
    document.body.innerHTML =
      `<div id="workspace-component-item-0"><div class="workspace__component__items__list">` +
      `<div style="display:${parentDisplay};"><div id="header_row" style="display:flex;"></div></div>` +
      `</div></div>`;
  };

  it("shows its own width under the gap, captioned, with no note when it's Fit", async () => {
    onCanvas("flex");
    const wrapper = mount(FlexLayoutStyle, { attachTo: document.body });
    await nextFrame();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('input[aria-label="Width"]').exists()).toBe(true);
    expect(wrapper.get(".width__caption").text()).toBe("Width");
    expect(wrapper.find(".width__says").exists()).toBe(false);
    wrapper.unmount();
  });

  it("has no width field when its parent isn't a Layout container", async () => {
    onCanvas("block");
    const wrapper = mount(FlexLayoutStyle, { attachTo: document.body });
    await nextFrame();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('input[aria-label="Width"]').exists()).toBe(false);
    wrapper.unmount();
  });
});
