<template>
  <div
    :draggable="true"
    class="component__items__list__item sm template__items__list__item"
    :style="{ backgroundColor: template.emailStyle?.backgroundColor }"
    :title="template.name"
    :aria-label="template.name"
    role="button"
    v-html="html"
    @dragstart="dragTemplateToCanvas($event, template)"
    @click="addAtEnd"
  ></div>
</template>
<script lang="ts">
import { computed, defineComponent, PropType } from "vue";
import { useRoute } from "vue-router";
import store from "@/store";
import { ui } from "@/assets/js/canvas";
import { focus } from "@/composables/canvas/focus";
import { drag_and_drop } from "@/composables/canvas/drag_and_drop";
import { useAddTemplate } from "@/composables/canvas/templates";
import type { Template } from "@/store/modules/templates";

/**
 * A Template's live thumbnail: its Sections rendered in order on its background, at the
 * email's width, scaled like component previews. Click adds it at the end; drag drops it.
 */
export default defineComponent({
  name: "TemplateItemsContainerListItem",
  props: {
    template: {
      type: Object as PropType<Template>,
      required: true,
    },
  },
  setup(props) {
    const route = useRoute();
    const { dragTemplateToCanvas } = drag_and_drop();
    const { addTemplate } = useAddTemplate();
    const { removeCurrentFocus, removeFocus } = focus();

    const html = computed(() =>
      props.template.sections.map((section) => section.html).join("")
    );

    const addAtEnd = async (event: Event) => {
      event.preventDefault();
      if (!route.params.id) return;
      ui.changeComponentItemsStatus(false);
      store.commit("canvas/SET_DROP_LOADING", true);
      // Let the drop skeleton paint before the Sections go in, as component clicks do.
      await new Promise((resolve) => setTimeout(resolve));
      const length = store.getters["canvas/workspaceComponents"].length;
      window.scrollTo(0, document.body.scrollHeight);
      removeCurrentFocus();
      removeFocus();
      addTemplate(props.template, length);
      store.commit("canvas/SET_DROP_LOADING", false);
    };

    return { html, dragTemplateToCanvas, addAtEnd };
  },
});
</script>
