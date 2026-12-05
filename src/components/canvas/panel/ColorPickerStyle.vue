<template>
  <div class="color__style">
    <!-- HEX · editable value · swatch (opens the picker), per the Figma colour design. -->
    <div ref="colorDisplay" class="color__style__container">
      <span class="color__style__label">{{ title }}</span>
      <input
        class="color__style__hex"
        type="text"
        :value="hex8ToHex(localColor.hex8)"
        :aria-label="`${title === 'HEX' ? 'Color' : title} hex`"
        maxlength="7"
        spellcheck="false"
        autocomplete="off"
        @change="typedHex"
        @keydown.enter="$event.target.blur()"
      />
      <button
        id="modals-trigger"
        v-tooltip="'Pick color'"
        type="button"
        class="color__style__swatch"
        :aria-label="label || 'Pick color'"
        @click="toggle"
      >
        <span :style="{ background: localColor.hex8 }" />
      </button>
    </div>

    <div ref="colorPicker" class="flex">
      <BaseColorPicker
        :class="props.type"
        :style="positionStyles"
        @cancel="close"
        v-model="localColor"
        v-if="show"
      />
    </div>
  </div>
</template>

<script setup>
import {
  defineProps,
  defineEmits,
  ref,
  watch,
  computed,
  onMounted,
  onBeforeUnmount,
} from "vue";
import BaseColorPicker from "@/components/canvas/panel/BaseColorPicker.vue";
import store from "@/store";
import { vTooltip } from "@/composables/tooltip";

const props = defineProps({
  type: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    default: "HEX",
  },
  // The swatch button's accessible name, e.g. "Background colour".
  label: {
    type: String,
    default: "",
  },
  modelValue: {
    type: Object,
    default: () => ({ hex8: "#FFFFFF" }),
  },
});

const emits = defineEmits(["update:modelValue", "toggle"]);

const show = computed(() => {
  return store.getters["modals/colorPicker"] === props.type;
});

// Create a local copy of `modelValue`
const localColor = ref({ ...props.modelValue });
const colorDisplay = ref(null);
const colorPicker = ref(null);

// Watch for changes in `modelValue` and sync `localColor`
watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal.hex8 !== localColor.value.hex8) {
      localColor.value = { ...newVal };
    }
  },
  { deep: true }
);

// Emit changes to `modelValue` only when `localColor` changes and is different
watch(
  localColor,
  (newVal) => {
    if (newVal.hex8 !== props.modelValue.hex8) {
      emits("update:modelValue", newVal);
    }
  },
  { deep: true }
);

const updateScreenHeight = () => {
  const height = window.innerHeight;
  if (!colorDisplay.value) return;
  const pickerHeight = 380; //Approx height of color picker

  const rect = colorDisplay.value.getBoundingClientRect();
  const topPositionFromViewport = rect.top;
  // console.log({ topPositionFromViewport });
  // const offsetTop = colorDisplay.value.offsetTop;
  const offsetTop = topPositionFromViewport;
  const offsetFromBottom = height - offsetTop;

  // const offsetHeight = colorPicker.value.offsetHeight;
  // console.log({ offsetHeight });

  if (offsetFromBottom > pickerHeight) {
    screenHeight.value = offsetTop + 40 + 10; //40 is the color picker display height
  } else if (offsetTop > pickerHeight) {
    screenHeight.value = height - offsetFromBottom - pickerHeight;
  } else {
    screenHeight.value = 40;
  }
};

watch(
  show,
  (newVal) => {
    if (newVal) {
      updateScreenHeight();
    }
  },
  { immediate: true }
);

const screenHeight = ref(window.innerHeight);
const positionStyles = computed(() => {
  return {
    top: `${screenHeight.value}px`,
  };
});

onMounted(() => {
  updateScreenHeight();
  window.addEventListener("resize", updateScreenHeight);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateScreenHeight);
});

const hex8ToHex = (hex8) => {
  return hex8.slice(0, 7).toUpperCase();
};

// Accepts "#1E1F26", "1e1f26" or "#abc"; keeps the colour's transparency.
const typedHex = (event) => {
  const input = event.target;
  const raw = input.value.trim().replace(/^#/, "");
  const full = /^[0-9a-f]{3}$/i.test(raw)
    ? raw.replace(/./g, (c) => c + c)
    : raw;
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    input.value = hex8ToHex(localColor.value.hex8);
    return;
  }
  const alpha = localColor.value.hex8?.slice(7, 9) || "FF";
  localColor.value = {
    ...localColor.value,
    hex8: `#${full.toUpperCase()}${alpha}`,
  };
  input.value = `#${full.toUpperCase()}`;
};

const toggle = () => {
  store.commit("modals/TOGGLE_STRING_MODAL", {
    modal: "color_picker",
    value: props.type,
  });
  emits("toggle");
};

const close = () => {
  store.commit("modals/CLOSE_MODAL", "color_picker");
};
</script>
