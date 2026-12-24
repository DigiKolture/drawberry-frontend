<template>
  <div
    class="gallery-card"
    role="button"
    tabindex="0"
    :aria-label="`Start with ${template.name}`"
    @click="start"
    @keydown.enter.self="start"
  >
    <div
      class="gallery-card__thumb"
      aria-hidden="true"
      :style="{ backgroundColor: template.emailStyle?.backgroundColor }"
    >
      <div class="gallery-card__email" v-html="html"></div>
    </div>
    <button
      type="button"
      class="gallery-card__preview"
      @click.stop="openPreview"
      @keydown.enter.stop
    >
      Preview
    </button>
    <div class="gallery-card__name">{{ template.name }}</div>
    <div class="gallery-card__category">{{ template.category }}</div>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, PropType } from "vue";
import store from "@/store";
import { templateHtml } from "@/composables/canvas/templates";
import { useStartProject } from "@/composables/project/start";
import type { Template } from "@/store/modules/templates";

/** A Template in the gallery: click starts a project from it; Preview opens the pop-up. */
export default defineComponent({
  name: "TemplateGalleryCard",
  props: {
    template: { type: Object as PropType<Template>, required: true },
  },
  setup(props) {
    const { startFromTemplate } = useStartProject();
    const html = computed(() => templateHtml(props.template));
    const start = () => {
      store.commit("templates/SET_GALLERY_OPEN", false);
      startFromTemplate(props.template);
    };
    const openPreview = () =>
      store.commit("templates/SET_PREVIEW_TEMPLATE", props.template);
    return { html, start, openPreview };
  },
});
</script>

<style scoped>
.gallery-card {
  position: relative;
  cursor: pointer;
  border-radius: 6px;
  min-width: 0;
}

.gallery-card:focus-visible {
  outline: 2px solid #1873cd;
  outline-offset: 3px;
}

/* The top of the email at the card's full width: only the bottom is cut off. */
.gallery-card__thumb {
  height: 300px;
  overflow: hidden;
  border-radius: 6px;
  background: #ffffff;
  box-shadow: 0 0 0 1px #45485699;
}

.gallery-card:hover .gallery-card__thumb {
  box-shadow: 0 0 0 2px #1873cd;
}

.gallery-card__email {
  width: 600px;
  zoom: 0.4;
  pointer-events: none;
}

.gallery-card__name {
  margin-top: 8px;
  color: #ffffff;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gallery-card__category {
  color: #848f9f;
  font-size: 12px;
  line-height: 18px;
}

.gallery-card__preview {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px 10px;
  border-radius: 4px;
  background: #1e1f26e6;
  color: #ffffff;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  opacity: 0;
  transition: opacity 0.12s ease;
}

.gallery-card:hover .gallery-card__preview,
.gallery-card:focus-within .gallery-card__preview {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .gallery-card__preview {
    transition: none;
  }
}
</style>
