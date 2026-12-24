<template>
  <div
    class="component__items__container template__items__container hide"
    id="template-items"
  >
    <TemplateItemsContainerListItem
      v-for="template in templates"
      :key="template._id"
      :template="template"
    />
    <TemplatePreviewModal />
  </div>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import TemplateItemsContainerListItem from "@/components/canvas/sidebar/templates/TemplateItemsContainerListItem.vue";
import TemplatePreviewModal from "@/components/canvas/sidebar/templates/TemplatePreviewModal.vue";

/** The opened Category's Templates, in the same flyout components use. */
export default defineComponent({
  name: "TemplateItemsContainer",
  components: { TemplateItemsContainerListItem, TemplatePreviewModal },
  setup() {
    const templates = computed(
      () => store.getters["templates/selectedTemplates"]
    );
    return { templates };
  },
});
</script>

<style scoped>
* {
  box-sizing: content-box;
}
</style>
