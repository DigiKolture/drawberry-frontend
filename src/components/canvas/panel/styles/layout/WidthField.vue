<!-- The width of a child of a Layout container, in one field built like Gap: the mode's icon,
     the value, and a menu of Fill / Fit / Fixed. Fill, Fit and Custom show as a word; Fixed
     shows its px. Focus shows the px to type; typing a number or ↑ / ↓ makes it Fixed. -->
<template>
  <div class="width__field__wrap">
    <span v-if="caption" class="width__caption">Width</span>
    <div
      ref="field"
      class="flex__layout__gap width__field"
      :class="{ set: mode === 'fixed' }"
    >
      <span
        v-tooltip="`Width: ${modeName}`"
        class="flex__layout__gap__handle width__field__icon"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path :d="mode === 'custom' ? CUSTOM_ICON : ICONS[mode]" />
        </svg>
      </span>
      <span class="flex__layout__gap__value">
        <input
          type="text"
          inputmode="numeric"
          aria-label="Width"
          class="canvas__input__number"
          :class="{ word: showsWord }"
          :value="text"
          :style="{ width: `${text.length + 1}ch` }"
          @focus="onFocus"
          @blur="focused = false"
          @change="typed"
          @keydown="nudge"
        />
        <span v-if="!showsWord" class="flex__layout__unit">PX</span>
      </span>
      <button
        type="button"
        v-tooltip="'Width options'"
        class="flex__layout__gap__toggle"
        aria-label="Width options"
        :aria-expanded="open ? 'true' : 'false'"
        @click="open = !open"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4.5 6.5 8 10l3.5-3.5" />
        </svg>
      </button>
      <div v-show="open" class="width__menu" role="menu">
        <button
          v-for="option in WIDTH_MODES"
          :key="option"
          type="button"
          role="menuitemradio"
          :aria-label="NAMES[option]"
          :aria-checked="mode === option ? 'true' : 'false'"
          @click="pick(option)"
        >
          <svg class="width__icon" viewBox="0 0 16 16" aria-hidden="true">
            <path :d="ICONS[option]" />
          </svg>
          <span class="width__menu__text">
            <span>{{ NAMES[option] }}</span>
            <small>{{ menuHint(option) }}</small>
          </span>
          <svg
            v-if="mode === option"
            class="width__check"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import {
  WIDTH_MODES,
  WidthMode,
} from "@/composables/canvas/panel/child-sizing";
import {
  useChildWidth,
  WIDTH_ICONS as ICONS,
  WIDTH_NAMES as NAMES,
} from "@/composables/canvas/panel/child-width";
import { vTooltip } from "@/composables/tooltip";

// Three dashes: a size set some other way.
const CUSTOM_ICON = "M2.5 8h1.5M7.25 8h1.5M12 8h1.5";

export default defineComponent({
  name: "WidthField",
  directives: { tooltip: vTooltip },
  props: {
    /** Shows a small "Width" caption, for when the field sits inside another group. */
    caption: { type: Boolean, default: false },
  },
  setup() {
    const width = useChildWidth();
    const { mode, modeName, px, apply, focusedElement } = width;
    const focused = ref(false);
    const open = ref(false);
    const field = ref<HTMLElement | null>(null);

    const showsWord = computed(() => !focused.value && mode.value !== "fixed");
    const text = computed(() =>
      showsWord.value ? modeName.value : String(px.value)
    );
    const onFocus = (event: Event) => {
      focused.value = true;
      const input = event.target as HTMLInputElement;
      // Select once the px has replaced the word.
      requestAnimationFrame(() => input.select());
    };

    const pick = (choice: WidthMode) => {
      open.value = false;
      apply(choice);
    };

    // The menu closes on a click elsewhere or Escape.
    const close = (event: Event) => {
      if (!open.value) return;
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") open.value = false;
      } else if (!field.value?.contains(event.target as Node)) {
        open.value = false;
      }
    };
    onMounted(() => {
      document.addEventListener("pointerdown", close);
      document.addEventListener("keydown", close);
    });
    onBeforeUnmount(() => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    });
    watch(
      () => focusedElement.value?.id,
      () => (open.value = false)
    );

    return {
      mode,
      modeName,
      typed: width.typed,
      nudge: width.nudge,
      menuHint: width.menuHint,
      focused,
      open,
      field,
      showsWord,
      text,
      onFocus,
      pick,
      NAMES,
      ICONS,
      CUSTOM_ICON,
      WIDTH_MODES,
    };
  },
});
</script>
