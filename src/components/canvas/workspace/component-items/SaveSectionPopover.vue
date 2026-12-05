<template>
  <!-- data-canvas-chrome: editor UI, skipped by the compiler's measurement. -->
  <form
    class="save-section"
    role="dialog"
    :aria-labelledby="`${uid}-title`"
    data-canvas-chrome
    @submit.prevent="save"
    @keydown.stop="onKeydown"
  >
    <h5 :id="`${uid}-title`">Save to Workspace</h5>
    <label :for="`${uid}-name`">Name</label>
    <input
      :id="`${uid}-name`"
      ref="nameInput"
      v-model="name"
      type="text"
      maxlength="80"
      autocomplete="off"
    />
    <label :for="`${uid}-category`">Category</label>
    <select :id="`${uid}-category`" v-model="category">
      <option v-for="option in categories" :key="option.id" :value="option.id">
        {{ option.name }}
      </option>
    </select>
    <p v-if="error" class="save-section__error" role="alert">{{ error }}</p>
    <div class="save-section__buttons">
      <button type="button" class="save-section__cancel" @click="close">
        Cancel
      </button>
      <button type="submit" class="save-section__save" :disabled="!canSave">
        {{ saving ? "Saving…" : "Save" }}
      </button>
    </div>
  </form>
</template>
<script lang="ts">
import { computed, defineComponent, onMounted, ref } from "vue";
import store from "@/store";
import { canvas } from "@/composables/canvas/canvas";
import { sectionCategory } from "@/composables/workspace/saved-component-items";

// "★ Save" from the Section toolbar: name the Section and pick a Category, then save it
// to the Workspace as a Saved component item.
export default defineComponent({
  name: "SaveSectionPopover",
  props: {
    // The Section, as the Canvas holds it.
    section: {
      type: Object,
      required: true,
    },
  },
  emits: ["close"],
  setup(props, { emit }) {
    const { removeClasses } = canvas();
    const uid = `save-section-${props.section.id}`;

    const categories = computed(
      () => store.getters["components/components"] || []
    );

    // Prefilled with the Section's own label until the Assistant suggests names.
    const name = ref<string>(props.section.componentItemName || "");
    const category = ref<string>(
      sectionCategory(
        props.section.componentItem,
        categories.value,
        store.getters["workspace/savedComponentItems"]
      )
    );
    const saving = ref(false);
    const error = ref("");
    const nameInput = ref<HTMLInputElement | null>(null);

    const canSave = computed(
      () => !saving.value && !!name.value.trim() && !!category.value
    );

    onMounted(() => nameInput.value?.select());

    const close = () => emit("close");

    // Keys stay in the popover: the Canvas's own shortcuts (undo, save) mustn't fire.
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    const save = async () => {
      if (!canSave.value) return;
      saving.value = true;
      error.value = "";
      try {
        // Saved the way the project saves a Section: its template html plus its json.
        const saved = await store.dispatch("workspace/saveSection", {
          name: name.value.trim(),
          category: category.value,
          html: props.section.defaultHtml,
          json: removeClasses(JSON.parse(JSON.stringify(props.section.json))),
        });
        store.dispatch("toast/showToast", {
          message: `Saved "${saved.name}" to your Workspace`,
        });
        close();
      } catch (err) {
        error.value =
          err instanceof Error ? err.message : "The Section wasn't saved";
      } finally {
        saving.value = false;
      }
    };

    return {
      uid,
      categories,
      name,
      category,
      saving,
      error,
      nameInput,
      canSave,
      close,
      onKeydown,
      save,
    };
  },
});
</script>
