<template>
  <!-- data-canvas-chrome: editor UI, never part of the design (see measure.ts). -->
  <div
    v-if="visible"
    ref="root"
    class="assistant__qa"
    :style="position"
    role="toolbar"
    aria-label="Quick actions"
    data-canvas-chrome
    @click.stop
    @mousedown.stop
  >
    <span class="assistant__qa__lead" aria-hidden="true">✦</span>
    <button type="button" @click="run({ kind: 'shorten', option: null })">
      Shorten
    </button>
    <button type="button" @click="run({ kind: 'longer', option: null })">
      Longer
    </button>
    <button
      type="button"
      aria-haspopup="menu"
      :aria-expanded="menu === 'tone' ? 'true' : 'false'"
      @click="toggle('tone')"
    >
      Tone ▾
    </button>
    <button
      type="button"
      aria-haspopup="menu"
      :aria-expanded="menu === 'translate' ? 'true' : 'false'"
      @click="toggle('translate')"
    >
      Translate ▾
    </button>
    <span class="assistant__qa__sep" aria-hidden="true" />
    <button type="button" @click="ask">Ask…</button>

    <div
      v-if="menu === 'tone'"
      class="assistant__qa__menu"
      role="menu"
      aria-label="Tone"
    >
      <button
        v-for="tone in TONES"
        :key="tone.option"
        type="button"
        role="menuitem"
        @click="run({ kind: 'tone', option: tone.option })"
      >
        {{ tone.label }}
      </button>
    </div>
    <div
      v-if="menu === 'translate'"
      class="assistant__qa__menu languages"
      role="menu"
      aria-label="Translate"
    >
      <button
        v-for="language in LANGUAGES"
        :key="language"
        type="button"
        role="menuitem"
        @click="run({ kind: 'translate', option: language })"
      >
        {{ language }}
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import store from "@/store";
import { QuickAction, Scope } from "@/store/modules/assistant/types";
import { holdsText, LANGUAGES, TONES } from "@/composables/assistant/scope";

/**
 * The Quick action bar over a selected text on the Canvas (ticket 11, surface 7 A).
 * Each action runs a Turn scoped to that text; "Ask…" opens the Assistant with it as
 * the Scope.
 */
export default defineComponent({
  name: "AssistantQuickActions",
  props: {
    itemIndex: { type: Number, required: true },
  },
  setup(props) {
    const root = ref<HTMLElement | null>(null);
    const menu = ref<"tone" | "translate" | null>(null);
    const position = ref<Record<string, string>>({});

    const scope = computed<Scope | null>(
      () => store.getters["assistant/scope"]
    );
    const visible = computed(() => {
      const current = scope.value;
      if (current?.type !== "element") return false;
      if (store.getters["canvas/focusedIndex"] !== props.itemIndex)
        return false;
      if (!store.getters["assistant/canSend"]) return false;
      const section =
        store.getters["canvas/workspaceComponents"][props.itemIndex];
      return !!section && holdsText(section.json, current.elementId);
    });

    // Above the selected text, clear of the element's own drag and copy buttons.
    const place = async () => {
      await nextTick();
      const current = scope.value;
      if (!visible.value || current?.type !== "element") return;
      const container = document.getElementById(
        `workspace-component-item-${props.itemIndex}`
      );
      const wrapper = container?.parentElement;
      const element = container?.querySelector(`[id="${current.elementId}"]`);
      if (!wrapper || !element) return;
      const box = wrapper.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      position.value = {
        top: `${rect.top - box.top - 38}px`,
        left: `${Math.max(rect.left - box.left + 56, 0)}px`,
      };
    };
    watch(
      () => [
        visible.value,
        scope.value,
        store.getters["canvas/workspaceComponents"],
      ],
      () => {
        menu.value = null;
        place();
      },
      { immediate: true, deep: true }
    );

    const toggle = (which: "tone" | "translate") => {
      menu.value = menu.value === which ? null : which;
    };

    const closeOnOutside = (e: MouseEvent) => {
      if (menu.value && !root.value?.contains(e.target as Node))
        menu.value = null;
    };
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu.value = null;
    };
    onMounted(() => {
      document.addEventListener("mousedown", closeOnOutside);
      document.addEventListener("keydown", closeOnEscape);
    });
    onBeforeUnmount(() => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    });

    const run = (quickAction: QuickAction) => {
      menu.value = null;
      store.dispatch("assistant/quickAction", quickAction);
    };
    const ask = () => {
      menu.value = null;
      store.dispatch("assistant/ask");
    };

    return {
      root,
      menu,
      position,
      visible,
      toggle,
      run,
      ask,
      TONES,
      LANGUAGES,
    };
  },
});
</script>
