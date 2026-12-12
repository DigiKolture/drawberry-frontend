<template>
  <div ref="root" class="suggest" @keydown.esc.stop="close">
    <button
      type="button"
      class="suggest__button"
      :aria-label="`Suggest ${noun}`"
      :aria-expanded="open ? 'true' : 'false'"
      @click="toggle"
    >
      <span aria-hidden="true">✦</span> Suggest
    </button>
    <div v-if="open" class="suggest__menu" data-canvas-chrome>
      <p class="suggest__heading" aria-hidden="true">
        <span>✦</span> {{ heading }}
      </p>
      <p v-if="loading" class="suggest__note" role="status">Thinking…</p>
      <p v-else-if="error" class="suggest__note suggest__error" role="alert">
        {{ error }}
      </p>
      <ul
        v-else
        role="listbox"
        aria-label="Suggestions in your Voice"
        class="suggest__options"
      >
        <li
          v-for="option in options"
          :key="option"
          role="option"
          aria-selected="false"
          tabindex="0"
          class="suggest__option"
          @click="pick(option)"
          @keydown.enter.prevent="pick(option)"
          @keydown.space.prevent="pick(option)"
        >
          {{ option }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  PropType,
  ref,
  watch,
} from "vue";
import { suggest, SuggestField } from "@/composables/assistant/suggest";

// The button's name stays clear of the field's label ("Subject line"), so the label
// names only the field.
const NOUNS: Record<"subjectLine" | "previewText", [string, string]> = {
  subjectLine: ["a subject", "Subject lines in your Voice"],
  previewText: ["a preview", "Preview text in your Voice"],
};

// "✦ Suggest" beside a field: three options in the Workspace's Voice, from the backend.
// Picking one emits it; the field takes it like any edit. Nothing changes otherwise.
export default defineComponent({
  name: "AssistantSuggest",
  props: {
    field: {
      type: String as PropType<Exclude<SuggestField, "sectionName">>,
      required: true,
    },
  },
  emits: ["pick"],
  setup(props, { emit }) {
    const root = ref<HTMLElement | null>(null);
    const open = ref(false);
    const loading = ref(false);
    const error = ref("");
    const options = ref<string[]>([]);
    let request = 0;

    const noun = computed(() => NOUNS[props.field][0]);
    const heading = computed(() => NOUNS[props.field][1]);

    const close = () => {
      open.value = false;
      request++;
    };

    const load = async () => {
      const mine = ++request;
      loading.value = true;
      error.value = "";
      options.value = [];
      try {
        const found = await suggest(props.field);
        if (mine !== request) return;
        options.value = found;
        if (!found.length) error.value = "No suggestions this time. Try again.";
      } catch (err) {
        if (mine !== request) return;
        error.value =
          err instanceof Error ? err.message : "Couldn't suggest anything.";
      } finally {
        if (mine === request) loading.value = false;
      }
    };

    const toggle = () => {
      if (open.value) return close();
      open.value = true;
      load();
    };

    const pick = (option: string) => {
      emit("pick", option);
      close();
    };

    // A click anywhere else closes it.
    const onPointerDown = (event: PointerEvent) => {
      if (root.value && !root.value.contains(event.target as Node)) close();
    };
    watch(open, (isOpen) => {
      if (isOpen) document.addEventListener("pointerdown", onPointerDown);
      else document.removeEventListener("pointerdown", onPointerDown);
    });
    onBeforeUnmount(() =>
      document.removeEventListener("pointerdown", onPointerDown)
    );

    return {
      root,
      open,
      loading,
      error,
      options,
      noun,
      heading,
      toggle,
      close,
      pick,
    };
  },
});
</script>
