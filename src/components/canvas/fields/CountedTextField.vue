<template>
  <div class="counted__field">
    <div class="counted__field__head">
      <label :for="id" class="counted__field__label">{{ label }}</label>
      <!-- Beside the label: "✦ Suggest", say. -->
      <slot name="action" />
    </div>
    <textarea
      v-if="multiline"
      :id="id"
      class="canvas__textarea"
      :value="modelValue"
      :placeholder="placeholder"
      :maxlength="maxlength"
      @input="update"
    />
    <input
      v-else
      :id="id"
      class="counted__field__input"
      type="text"
      :value="modelValue"
      :placeholder="placeholder"
      :maxlength="maxlength"
      @input="update"
    />
    <p class="counted__field__count" :class="{ over: count > limit }">
      {{ count }} / {{ limit }}
    </p>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";

let nextId = 0;

// A labelled text field with a soft character limit, shown as "33 / 60". Going over the
// limit is allowed; the count only turns to a warning colour.
export default defineComponent({
  name: "CountedTextField",
  props: {
    label: { type: String, required: true },
    modelValue: { type: String, default: "" },
    limit: { type: Number, required: true },
    placeholder: { type: String, default: "" },
    multiline: { type: Boolean, default: false },
    maxlength: { type: Number, required: false },
  },
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    const id = `counted-field-${nextId++}`;
    // Counts characters as people see them, so an emoji counts once.
    const count = computed(() => Array.from(props.modelValue || "").length);
    const update = (event: Event) => {
      emit("update:modelValue", (event.target as HTMLInputElement).value);
    };
    return { id, count, update };
  },
});
</script>
