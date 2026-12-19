import { mount } from "@vue/test-utils";
import { reactive } from "vue";
import BaseNumberField from "@/components/canvas/panel/BaseNumberField.vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";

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
  mockFake.breakpoint = "desktop";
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

  it("explains itself in plain words", () => {
    expect(
      field().get(".panel__number__handle").attributes("data-tooltip")
    ).toBe("Font size · drag to change");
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

  it("uses the label as the tooltip unless one is given", () => {
    const wrapper = control();
    expect(
      wrapper.get('[aria-label="Align text left"]').attributes("data-tooltip")
    ).toBe("Align text left");
    expect(wrapper.get('[aria-label="Wrap"]').attributes("data-tooltip")).toBe(
      "Wrap (coming soon)"
    );
    expect(
      wrapper.get('[aria-label="Wrap"]').attributes("disabled")
    ).toBeDefined();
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
