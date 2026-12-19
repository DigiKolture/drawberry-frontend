import { Directive, reactive } from "vue";

/**
 * One tooltip for the whole app. Controls opt in with `v-tooltip="'Font size'"`;
 * `BaseTooltip` (mounted once in App.vue) draws it on top of everything, so a
 * scrolling panel or the canvas can't clip or cover it.
 */
export const tooltip = reactive({
  text: "",
  visible: false,
  /** The trigger's box on screen, for placing the tooltip. */
  rect: { top: 0, bottom: 0, left: 0, width: 0 },
});

export const TOOLTIP_ID = "app-tooltip";
const SHOW_DELAY = 400;

type Bound = HTMLElement & {
  __tooltip?: {
    text: string;
    timer?: number;
    held: boolean;
    off: () => void;
  };
};

let current: Bound | null = null;

const hide = (el?: Bound) => {
  if (el?.__tooltip) window.clearTimeout(el.__tooltip.timer);
  if (el && current !== el) return;
  current?.removeAttribute("aria-describedby");
  current = null;
  tooltip.visible = false;
};

const show = (el: Bound) => {
  const state = el.__tooltip;
  if (!state || !state.text || state.held) return;
  // An open menu or popover says enough on its own.
  if (el.getAttribute("aria-expanded") === "true") return;
  const box = el.getBoundingClientRect();
  tooltip.rect = {
    top: box.top,
    bottom: box.bottom,
    left: box.left,
    width: box.width,
  };
  tooltip.text = state.text;
  tooltip.visible = true;
  current = el;
  el.setAttribute("aria-describedby", TOOLTIP_ID);
};

const schedule = (el: Bound) => {
  if (!el.__tooltip) return;
  window.clearTimeout(el.__tooltip.timer);
  el.__tooltip.timer = window.setTimeout(() => show(el), SHOW_DELAY);
};

const textOf = (value: unknown) => (typeof value === "string" ? value : "");

export const vTooltip: Directive<Bound, string | undefined> = {
  mounted(el, binding) {
    const enter = () => schedule(el);
    const leave = () => hide(el);
    // Keyboard focus shows it; a mouse click's focus doesn't.
    const focus = () => {
      if (el.matches(":focus-visible")) schedule(el);
    };
    // Pressing or dragging the control hides it until the pointer is released.
    const press = () => {
      if (el.__tooltip) el.__tooltip.held = true;
      hide(el);
    };
    const release = () => {
      if (el.__tooltip) el.__tooltip.held = false;
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide(el);
    };

    el.addEventListener("mouseenter", enter);
    el.addEventListener("mouseleave", leave);
    el.addEventListener("focus", focus);
    el.addEventListener("blur", leave);
    el.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    el.addEventListener("keydown", key);

    el.__tooltip = {
      text: textOf(binding.value),
      held: false,
      off: () => {
        el.removeEventListener("mouseenter", enter);
        el.removeEventListener("mouseleave", leave);
        el.removeEventListener("focus", focus);
        el.removeEventListener("blur", leave);
        el.removeEventListener("pointerdown", press);
        window.removeEventListener("pointerup", release);
        el.removeEventListener("keydown", key);
      },
    };
  },
  updated(el, binding) {
    if (!el.__tooltip) return;
    el.__tooltip.text = textOf(binding.value);
    if (current === el) {
      if (el.__tooltip.text) tooltip.text = el.__tooltip.text;
      else hide(el);
    }
  },
  beforeUnmount(el) {
    hide(el);
    el.__tooltip?.off();
    delete el.__tooltip;
  },
};
