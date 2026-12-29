<template>
  <div class="brand-kit__words" :class="`brand-kit__words--${variant}`">
    <ul v-if="items.length" :aria-label="label">
      <li v-for="(item, index) in items" :key="`${index}-${item}`">
        <span>{{ item }}</span>
        <button
          type="button"
          class="brand-kit__remove"
          :aria-label="`Remove ${item}`"
          @click="remove(index)"
        >
          ✕
        </button>
      </li>
    </ul>
    <input
      type="text"
      class="brand-kit__input"
      :aria-label="placeholder"
      :placeholder="placeholder"
      :maxlength="maxLength"
      v-model="draft"
      @keydown.enter.prevent="add"
      @blur="add"
    />
  </div>
</template>
<script lang="ts">
import { defineComponent, PropType, ref } from "vue";

// An editable list of short strings: tone-word chips, or Do / Don't rules.
export default defineComponent({
  name: "BrandKitWords",
  props: {
    items: { type: Array as PropType<string[]>, required: true },
    label: { type: String, required: true },
    placeholder: { type: String, required: true },
    maxLength: { type: Number, default: 200 },
    variant: { type: String as PropType<"chips" | "rules">, default: "rules" },
  },
  emits: ["change"],
  setup(props, { emit }) {
    const draft = ref("");

    const add = () => {
      const word = draft.value.trim();
      draft.value = "";
      if (!word || props.items.includes(word)) return;
      emit("change", [...props.items, word]);
    };

    const remove = (index: number) =>
      emit(
        "change",
        props.items.filter((_, i) => i !== index)
      );

    return { draft, add, remove };
  },
});
</script>
