<template>
  <div
    :draggable="true"
    class="template__card"
    :aria-label="`Add ${template.name}`"
    role="button"
    tabindex="0"
    @dragstart="dragTemplateToCanvas($event, template)"
    @click="addAtEnd"
    @keydown.enter.self="addAtEnd"
  >
    <div
      class="template__card__thumb"
      :style="{ backgroundColor: template.emailStyle?.backgroundColor }"
    >
      <div class="component__items__list__item sm" v-html="html"></div>
    </div>
    <button
      type="button"
      class="template__card__preview"
      draggable="false"
      @click.stop="openPreview"
      @keydown.enter.stop
    >
      Preview
    </button>
    <div class="template__card__name">{{ template.name }}</div>
  </div>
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
 * A Template card: a live thumbnail of the top of the email, at the card's full width,
 * with the name under it. Click adds it at the end; drag drops it. The Preview button
 * (shown on hover and focus) opens the Preview pop-up.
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

    const openPreview = () =>
      store.commit("templates/SET_PREVIEW_TEMPLATE", props.template);

    return { html, dragTemplateToCanvas, addAtEnd, openPreview };
  },
});
</script>
