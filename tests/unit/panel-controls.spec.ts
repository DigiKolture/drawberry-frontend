import { mount } from "@vue/test-utils";
import { reactive } from "vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import { tooltip, TOOLTIP_ID } from "@/composables/tooltip";

// Hovers an element and waits out the tooltip's delay; returns what the tooltip says.
const hoverTip = async (el: { trigger: (event: string) => Promise<void> }) => {
  await el.trigger("mouseenter");
  jest.advanceTimersByTime(500);
  return tooltip.visible ? tooltip.text : "";
};

const mockFake = reactive({ breakpoint: "desktop" });

jest.mock("@/store", () => ({
  __esModule: true,
  default: {
    getters: {
      get "canvas/breakpoint"() {
        return mockFake.breakpoint;
      },
    },
  },
}));

// BaseIcon loads every icon through webpack's require.context, which Jest doesn't have.
jest.mock("@/components/icon/BaseIcon.vue", () => ({
  name: "BaseIcon",
  props: ["icon"],
  template: "<svg />",
}));

beforeEach(() => {
  jest.useFakeTimers();
  mockFake.breakpoint = "desktop";
  tooltip.visible = false;
});

afterEach(() => {
  jest.useRealTimers();
});

describe("number field", () => {
  const field = (props: Record<string, unknown> = {}) =>
    mount(BaseNumberField, {
      props: { modelValue: "12", label: "Font size", ...props },
    });
  const emitted = (wrapper: ReturnType<typeof field>) =>
    (wrapper.emitted("update:modelValue") || []).map(([value]) => value);

  it("shows the value with a faint unit after it", () => {
    const wrapper = field();
    expect(
      (wrapper.get('input[aria-label="Font size"]').element as HTMLInputElement)
        .value
    ).toBe("12");
    expect(wrapper.get(".panel__number__unit").text()).toBe("PX");
  });

  it("shows no unit when there isn't one", () => {
    expect(field({ unit: "" }).find(".panel__number__unit").exists()).toBe(
      false
    );
  });

  it("names itself in a short tooltip", async () => {
    expect(await hoverTip(field().get(".panel__number__handle"))).toBe(
      "Font size"
    );
  });

  it("can sit beside a slider", async () => {
    const wrapper = field({ slider: true, sliderMax: 50 });
    const range = wrapper.get('input[type="range"]');
    expect(range.attributes("max")).toBe("50");
    await range.setValue("30");
    expect(emitted(wrapper)).toEqual(["30"]);
  });

  it.each([
    ["20", "20"],
    ["-5", "0"],
    ["2000", "999"],
    ["abc", "12"],
  ])("turns a typed %p into %p", async (typed, expected) => {
    const wrapper = field();
    const input = wrapper.get("input");
    await input.setValue(typed); // fires the change event
    expect((input.element as HTMLInputElement).value).toBe(expected);
    if (expected !== "12") expect(emitted(wrapper)).toEqual([expected]);
  });

  it.each([
    [{ key: "ArrowUp" }, "13"],
    [{ key: "ArrowDown" }, "11"],
    [{ key: "ArrowUp", shiftKey: true }, "22"],
    [{ key: "ArrowDown", shiftKey: true }, "2"],
  ])("%p nudges the value to %p", async (keys, expected) => {
    const wrapper = field();
    await wrapper.get("input").trigger("keydown", keys);
    expect(emitted(wrapper)).toEqual([expected]);
  });

  it("works in steps smaller than 1 and below 0 when allowed", async () => {
    const wrapper = field({ modelValue: "0.2", min: -20, step: 0.1 });
    await wrapper.get("input").trigger("keydown", { key: "ArrowDown" });
    await wrapper
      .get("input")
      .trigger("keydown", { key: "ArrowDown", shiftKey: true });
    expect(emitted(wrapper)).toEqual(["0.1", "-0.8"]);
  });

  it("changes the value live while the icon is dragged", async () => {
    const wrapper = field();
    const handle = wrapper.get(".panel__number__handle");
    await handle.trigger("pointerdown", { button: 0, clientX: 100 });
    await handle.trigger("pointermove", { clientX: 105 });
    await handle.trigger("pointermove", { clientX: 103 });
    await handle.trigger("pointerup");
    expect(emitted(wrapper)).toEqual(["17", "15"]);
  });
});

describe("slider range", () => {
  const offset = (modelValue: string) =>
    mount(BaseNumberField, {
      props: {
        modelValue,
        label: "Shadow Y offset",
        slider: true,
        min: -200,
        max: 200,
        sliderMin: -20,
        sliderMax: 20,
      },
    });
  const range = (wrapper: ReturnType<typeof offset>) =>
    wrapper.get('input[type="range"]');

  it("covers the usual range, with a tick at 0 when it goes both ways", () => {
    const wrapper = offset("4");
    expect(range(wrapper).attributes("min")).toBe("-20");
    expect(range(wrapper).attributes("max")).toBe("20");
    expect(wrapper.get(".panel__number__zero").attributes("style")).toContain(
      "--at: 0.5"
    );
  });

  it("stretches to reach a value typed past its end", () => {
    const wrapper = offset("-150");
    expect(range(wrapper).attributes("min")).toBe("-150");
    expect(range(wrapper).attributes("max")).toBe("20");
  });

  it("holds still while it's being dragged", async () => {
    const wrapper = offset("120");
    await range(wrapper).trigger("pointerdown");
    await wrapper.setProps({ modelValue: "10" });
    expect(range(wrapper).attributes("max")).toBe("120");
    await range(wrapper).trigger("pointerup");
    expect(range(wrapper).attributes("max")).toBe("20");
  });

  it("has no tick when it only goes one way", () => {
    const wrapper = mount(BaseNumberField, {
      props: { modelValue: "3", label: "Blur", slider: true, sliderMax: 50 },
    });
    expect(wrapper.find(".panel__number__zero").exists()).toBe(false);
  });
});

describe("segmented control", () => {
  const options = [
    { value: "left", label: "Align text left", icon: "text-align/left" },
    { value: "center", label: "Align text center", icon: "text-align/center" },
    {
      value: "wrap",
      label: "Wrap",
      tooltip: "Wrap (coming soon)",
      disabled: true,
    },
  ];
  const control = () =>
    mount(BaseSegmentedControl, {
      props: { modelValue: "left", options, label: "Text align" },
    });

  it("names the group and marks the picked option", () => {
    const wrapper = control();
    expect(wrapper.attributes("aria-label")).toBe("Text align");
    expect(
      wrapper.get('[aria-label="Align text left"]').attributes("aria-pressed")
    ).toBe("true");
    expect(
      wrapper.get('[aria-label="Align text center"]').attributes("aria-pressed")
    ).toBe("false");
  });

  it("picks an option", async () => {
    const wrapper = control();
    await wrapper.get('[aria-label="Align text center"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([["center"]]);
  });

  it("uses the label as the tooltip unless one is given", async () => {
    const wrapper = control();
    expect(await hoverTip(wrapper.get('[aria-label="Align text left"]'))).toBe(
      "Align text left"
    );
    expect(await hoverTip(wrapper.get('[aria-label="Wrap"]'))).toBe(
      "Wrap (coming soon)"
    );
    expect(
      wrapper.get('[aria-label="Wrap"]').attributes("aria-disabled")
    ).toBeDefined();
  });

  it("ignores a click on a locked option", async () => {
    const wrapper = control();
    await wrapper.get('[aria-label="Wrap"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });

  it("can show words instead of icons, and a small size", async () => {
    const wrapper = mount(BaseSegmentedControl, {
      props: {
        modelValue: "inner",
        label: "Spacing",
        display: "text",
        size: "small",
        options: [
          { value: "inner", label: "Inner", tooltip: "Padding" },
          { value: "outer", label: "Outer" },
        ],
      },
    });
    const [inner, outer] = wrapper.findAll("button");
    expect(inner.text()).toBe("Inner");
    expect(wrapper.classes()).toContain("panel__segmented--small");
    // The words are the name; a tooltip shows only when it adds something.
    expect(await hoverTip(inner)).toBe("Padding");
    await inner.trigger("mouseleave");
    expect(await hoverTip(outer)).toBe("");
  });
});

describe("tooltip", () => {
  const control = () =>
    mount(BaseSegmentedControl, {
      props: {
        modelValue: "a",
        label: "Group",
        options: [{ value: "a", label: "Align left" }],
      },
    });

  it("waits a moment before showing, and links itself for screen readers", async () => {
    const button = control().get("button");
    await button.trigger("mouseenter");
    jest.advanceTimersByTime(100);
    expect(tooltip.visible).toBe(false);
    jest.advanceTimersByTime(400);
    expect(tooltip.visible).toBe(true);
    expect(button.attributes("aria-describedby")).toBe(TOOLTIP_ID);
  });

  it("hides when the pointer leaves or presses", async () => {
    const button = control().get("button");
    expect(await hoverTip(button)).toBe("Align left");
    await button.trigger("mouseleave");
    expect(tooltip.visible).toBe(false);

    expect(await hoverTip(button)).toBe("Align left");
    await button.trigger("pointerdown");
    expect(tooltip.visible).toBe(false);
    expect(button.attributes("aria-describedby")).toBeUndefined();
  });

  it("hides on Escape", async () => {
    const button = control().get("button");
    await hoverTip(button);
    await button.trigger("keydown", { key: "Escape" });
    expect(tooltip.visible).toBe(false);
  });
});

describe("section badge", () => {
  const section = (props: { modifier: string; breakpointScoped?: boolean }) =>
    mount(PanelStyle, { props: { title: "Section", ...props } });

  it.each([
    ["padding", true],
    ["font-size", true],
    ["margin-top", true],
    ["border-radius", false],
    ["color", false],
  ])("on mobile, %p says Mobile: %p", (modifier, shown) => {
    mockFake.breakpoint = "mobile";
    expect(section({ modifier }).find(".panel__style__badge").exists()).toBe(
      shown
    );
  });

  it("says nothing on desktop", () => {
    expect(
      section({ modifier: "padding" }).find(".panel__style__badge").exists()
    ).toBe(false);
  });

  it("can be marked as per breakpoint", () => {
    mockFake.breakpoint = "mobile";
    expect(
      section({ modifier: "flex-layout", breakpointScoped: true })
        .get(".panel__style__badge")
        .text()
    ).toBe("Mobile");
  });
});
