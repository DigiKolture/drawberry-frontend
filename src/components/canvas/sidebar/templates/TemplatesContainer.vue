<template>
  <div class="components__container">
    <ul class="components__list" aria-label="Template categories">
      <li
        v-for="group in categories"
        :key="group.category"
        class="component__list-item"
      >
        <a
          class="component__list-link"
          :class="{ active: selectedCategory === group.category }"
          @click="openCategory(group.category)"
        >
          {{ group.category }}
        </a>
      </li>
    </ul>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, onMounted } from "vue";
import store from "@/store";
import { ui } from "@/assets/js/canvas";

/** The Templates tab's Categories. A click opens that Category's Templates, like components. */
export default defineComponent({
  name: "TemplatesContainer",
  setup() {
    const categories = computed(() => store.getters["templates/categories"]);
    const selectedCategory = computed(
      () => store.getters["templates/selectedCategory"]
    );

    onMounted(() => store.commit("templates/SET_SELECTED_CATEGORY", null));

    const openCategory = (category: string) => {
      ui.changeComponentItemsStatus(true, "template-items");
      document
        .getElementById("template-items")
        ?.scrollTo({ top: 0, behavior: "smooth" });
      store.commit("templates/SET_SELECTED_CATEGORY", category);
    };

    return { categories, selectedCategory, openCategory };
  },
});
</script>
