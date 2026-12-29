<template>
  <div ref="root" class="font-picker" @keydown.esc="close">
    <button
      type="button"
      class="canvas__select font-picker__trigger"
      :aria-label="label"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :style="{ fontFamily: modelValue || undefined }"
      @click="open = !open"
    >
      <span>{{ modelValue || "Choose a font" }}</span>
      <span aria-hidden="true">▾</span>
    </button>
    <div v-if="open" class="font-picker__menu" role="dialog" aria-label="Fonts">
      <template v-if="brandKitLoaded">
        <h6>
          Brand kit
          <span class="font-picker__scope"
            >· every project in this Workspace</span
          >
        </h6>
        <p v-if="!kitFonts.length" class="font-picker__empty">
          No Brand kit fonts yet. Add one with ＋ Kit.
        </p>
        <ul v-else aria-label="Brand kit fonts">
          <li v-for="font in kitFonts" :key="font.family">
            <button
              type="button"
              class="font-picker__font"
              :aria-pressed="font.family === modelValue"
              :style="{ fontFamily: font.family }"
              @click="choose(font.family)"
            >
              {{ font.family }}
            </button>
            <span class="font-picker__role">{{ font.roles }}</span>
          </li>
        </ul>
      </template>
      <h6>All fonts</h6>
      <input
        v-model="query"
        type="search"
        class="font-picker__search"
        aria-label="Search fonts"
        placeholder="Search fonts"
      />
      <ul aria-label="All fonts">
        <li v-for="family in shown" :key="family">
          <button
            type="button"
            class="font-picker__font"
            :aria-pressed="family === modelValue"
            @click="choose(family)"
          >
            {{ family }}
          </button>
          <span v-if="adding === family" class="font-picker__as">
            <button type="button" @click="addToKit(family, 'heading')">
              as Headings
            </button>
            <button type="button" @click="addToKit(family, 'body')">
              as Body
            </button>
          </span>
          <button
            v-else-if="brandKitLoaded"
            type="button"
            class="font-picker__kit"
            title="Add to the Brand kit, for every project in this Workspace"
            @click="adding = family"
          >
            ＋ Kit
          </button>
        </li>
      </ul>
      <p v-if="!shown.length" class="font-picker__empty">No fonts match.</p>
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
import store from "@/store";
import { BrandFontRole } from "@/store/modules/workspace/types";

// The font dropdown: Brand kit fonts first, then every font, each of which can be
// added to the Brand kit ("＋ Kit").
export default defineComponent({
  name: "FontPicker",
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, default: "Font" },
  },
  emits: ["update:modelValue"],
  setup(_props, { emit }) {
    const root = ref<HTMLElement | null>(null);
    const open = ref(false);
    const query = ref("");
    const adding = ref<string | null>(null);

    const families = computed<string[]>(() =>
      (store.getters["canvas/googleFonts"] || []).map(
        (font: { family: string }) => font.family
      )
    );
    const brandKit = computed(() => store.getters["workspace/brandKit"]);
    const brandKitLoaded = computed(() => !!brandKit.value);

    // Kit fonts the font list knows, once each, labelled with their roles.
    const kitFonts = computed(() => {
      const fonts = brandKit.value?.fonts || {};
      const roles: [string, string][] = [
        [fonts.heading, "Headings"],
        [fonts.body, "Body"],
      ];
      const byFamily = new Map<string, string[]>();
      for (const [family, role] of roles) {
        if (!family || !families.value.includes(family)) continue;
        byFamily.set(family, [...(byFamily.get(family) || []), role]);
      }
      return [...byFamily].map(([family, list]) => ({
        family,
        roles: list.join(" · "),
      }));
    });

    const shown = computed(() => {
      const q = query.value.trim().toLowerCase();
      return families.value.filter(
        (family) => !q || family.toLowerCase().includes(q)
      );
    });

    const close = () => {
      open.value = false;
      adding.value = null;
    };

    const choose = (family: string) => {
      emit("update:modelValue", family);
      close();
    };

    const addToKit = (family: string, role: BrandFontRole) => {
      adding.value = null;
      store
        .dispatch("workspace/setBrandFont", { role, family })
        .catch(() => undefined);
    };

    watch(open, (isOpen) => {
      if (!isOpen) query.value = "";
    });

    const onOutside = (event: MouseEvent) => {
      if (open.value && !root.value?.contains(event.target as Node)) close();
    };
    onMounted(() => document.addEventListener("mousedown", onOutside));
    onBeforeUnmount(() => document.removeEventListener("mousedown", onOutside));

    return {
      root,
      open,
      query,
      adding,
      kitFonts,
      shown,
      brandKitLoaded,
      close,
      choose,
      addToKit,
    };
  },
});
</script>
