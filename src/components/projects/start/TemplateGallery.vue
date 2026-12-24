<template>
  <Teleport to="body">
    <div v-if="open" class="gallery__backdrop" @mousedown.self="close">
      <div
        ref="dialog"
        class="gallery"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gallery-title"
        tabindex="-1"
        @keydown.esc="close"
      >
        <header class="gallery__header">
          <div>
            <h2 id="gallery-title" class="gallery__title">
              Start from a template
            </h2>
            <p class="gallery__subtitle">
              Pick an email to start from. You can change everything in it.
            </p>
          </div>
          <button
            type="button"
            class="gallery__close"
            aria-label="Close"
            @click="close"
          >
            <BaseIcon icon="close" />
          </button>
        </header>

        <div class="gallery__body">
          <nav class="gallery__nav" aria-label="Template categories">
            <button
              v-for="entry in navEntries"
              :key="entry.key"
              type="button"
              class="gallery__nav__item"
              :class="{ active: selected === entry.key }"
              :aria-pressed="selected === entry.key"
              @click="selected = entry.key"
            >
              <span>{{ entry.label }}</span>
              <span class="gallery__nav__count">{{ entry.count }}</span>
            </button>
          </nav>
          <div class="gallery__grid">
            <TemplateGalleryCard
              v-for="template in shown"
              :key="template._id"
              :template="template"
            />
          </div>
        </div>
      </div>
      <TemplatePreviewModal context="gallery" />
    </div>
  </Teleport>
</template>
<script lang="ts">
import { computed, defineComponent, nextTick, ref, watch } from "vue";
import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import TemplateGalleryCard from "@/components/projects/start/TemplateGalleryCard.vue";
import TemplatePreviewModal from "@/components/canvas/sidebar/templates/TemplatePreviewModal.vue";
import type { Template, TemplateCategory } from "@/store/modules/templates";

const ALL = "__all";

/**
 * The Template gallery, opened by Start from a template: only Templates, with "All
 * templates" and each Category (with counts) on the left. Clicking a card starts a project
 * from it; its Preview pop-up offers Start with this template.
 */
export default defineComponent({
  name: "TemplateGallery",
  components: { BaseIcon, TemplateGalleryCard, TemplatePreviewModal },
  setup() {
    const dialog = ref<HTMLElement | null>(null);
    const selected = ref(ALL);
    let returnFocusTo: HTMLElement | null = null;

    const open = computed(() => store.getters["templates/galleryOpen"]);
    const categories = computed<TemplateCategory[]>(
      () => store.getters["templates/categories"]
    );
    const all = computed<Template[]>(
      () => store.getters["templates/templates"]
    );

    const navEntries = computed(() => [
      { key: ALL, label: "All templates", count: all.value.length },
      ...categories.value.map((c) => ({
        key: c.category,
        label: c.category,
        count: c.templates.length,
      })),
    ]);
    const shown = computed(() =>
      selected.value === ALL
        ? all.value
        : categories.value.find((c) => c.category === selected.value)
            ?.templates ?? []
    );

    watch(open, async (now) => {
      if (now) {
        selected.value = ALL;
        returnFocusTo = document.activeElement as HTMLElement | null;
        await nextTick();
        dialog.value?.focus();
      } else {
        returnFocusTo?.focus?.();
        returnFocusTo = null;
      }
    });

    const close = () => {
      store.commit("templates/SET_PREVIEW_TEMPLATE", null);
      store.commit("templates/SET_GALLERY_OPEN", false);
    };

    return { dialog, open, selected, navEntries, shown, close };
  },
});
</script>

<style scoped>
.gallery__backdrop {
  position: fixed;
  inset: 0;
  z-index: 1500;
  background: rgba(30, 31, 38, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  font-family: "DM Sans", sans-serif;
}

.gallery {
  display: flex;
  flex-direction: column;
  width: min(1040px, 100%);
  height: min(780px, 100%);
  background: #353843;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.45);
  outline: none;
}

.gallery__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24px 24px 18px 28px;
  border-bottom: 1px solid #454856;
}

.gallery__title {
  color: #ffffff;
  font-size: 20px;
  line-height: 28px;
  font-weight: 700;
}

.gallery__subtitle {
  margin-top: 2px;
  color: #c2cbd6;
  font-size: 14px;
  line-height: 20px;
}

.gallery__close {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: #c2cbd6;
}

.gallery__close:hover {
  background: #494b57;
}

.gallery__body {
  flex: 1 1 auto;
  display: flex;
  min-height: 0;
}

.gallery__nav {
  flex: 0 0 220px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 16px 12px;
  border-right: 1px solid #454856;
  overflow-y: auto;
}

.gallery__nav__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 38px;
  padding: 0 12px;
  border-radius: 4px;
  color: #e1e6ed;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
}

.gallery__nav__item:hover,
.gallery__nav__item.active {
  background: #494b57;
  color: #ffffff;
}

.gallery__nav__count {
  color: #848f9f;
  font-size: 12px;
}

.gallery__grid {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, 240px);
  gap: 24px 20px;
  align-content: start;
  padding: 20px 24px 32px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.gallery__close:focus-visible,
.gallery__nav__item:focus-visible {
  outline: 2px solid #1873cd;
  outline-offset: 2px;
}
</style>
