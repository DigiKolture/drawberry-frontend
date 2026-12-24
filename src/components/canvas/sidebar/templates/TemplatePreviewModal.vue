<template>
  <Teleport to="body">
    <div
      v-if="template"
      class="template-preview__backdrop"
      @mousedown.self="close"
    >
      <div
        ref="dialog"
        class="template-preview"
        role="dialog"
        aria-modal="true"
        :aria-label="`Preview: ${template.name}`"
        tabindex="-1"
        @keydown.esc.stop="close"
        @keydown.tab="keepFocusInside"
      >
        <div
          ref="emailColumn"
          class="template-preview__email"
          aria-label="The whole email"
          role="img"
          :style="{ backgroundColor: template.emailStyle?.backgroundColor }"
        >
          <div
            class="template-preview__email__page"
            :style="{ zoom: emailZoom }"
            v-html="html"
          ></div>
        </div>

        <div class="template-preview__info">
          <button
            type="button"
            class="template-preview__close"
            aria-label="Close"
            @click="close"
          >
            <BaseIcon icon="close" />
          </button>
          <div class="template-preview__category">{{ template.category }}</div>
          <h2 class="template-preview__name">{{ template.name }}</h2>
          <p v-if="template.description" class="template-preview__description">
            {{ template.description }}
          </p>
          <div class="template-preview__sections">
            <div class="template-preview__sections__count">
              {{ sectionKinds.length }}
              {{ sectionKinds.length === 1 ? "Section" : "Sections" }}
            </div>
            <ul class="template-preview__chips">
              <li v-for="(kind, i) in sectionKinds" :key="i">{{ kind }}</li>
            </ul>
          </div>

          <div class="template-preview__actions">
            <button
              ref="primary"
              type="button"
              class="template-preview__button primary"
              @click="primaryAction"
            >
              {{ inGallery ? "Start with this template" : "Add to Canvas" }}
            </button>
            <button
              v-if="!inGallery && hasSections"
              type="button"
              class="template-preview__button"
              @click="replace"
            >
              Replace design
            </button>
            <button
              type="button"
              class="template-preview__button text"
              @click="close"
            >
              Back to templates
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
<script lang="ts">
import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  PropType,
  ref,
  watch,
} from "vue";
import { useStartProject } from "@/composables/project/start";
import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import { ui } from "@/assets/js/canvas";
import {
  sectionKind,
  templateHtml,
  useAddTemplate,
} from "@/composables/canvas/templates";
import type { Template } from "@/store/modules/templates";

/**
 * The Preview pop-up: the whole email on the left; on the right its Category, name,
 * description and Sections, then Add to Canvas, Replace design (only when the Canvas has
 * Sections) and Back to templates. Esc or × closes it. In the Template gallery the main
 * button is Start with this template, and there's no Replace design.
 */
export default defineComponent({
  name: "TemplatePreviewModal",
  components: { BaseIcon },
  props: {
    context: {
      type: String as PropType<"canvas" | "gallery">,
      default: "canvas",
    },
  },
  setup(props) {
    const { addTemplate, replaceDesign } = useAddTemplate();
    const { startFromTemplate } = useStartProject();
    const inGallery = computed(() => props.context === "gallery");
    const dialog = ref<HTMLElement | null>(null);
    const primary = ref<HTMLElement | null>(null);

    // The email is 600px wide, as it's sent. It shows at that size when there's room,
    // and shrinks to the column's width when there isn't; it never grows past 600px.
    const EMAIL_WIDTH = 600;
    const emailColumn = ref<HTMLElement | null>(null);
    const emailZoom = ref(1);
    const fitEmail = () => {
      const column = emailColumn.value;
      if (!column) return;
      const style = getComputedStyle(column);
      const room =
        column.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      emailZoom.value = Math.min(1, Math.max(room, 0) / EMAIL_WIDTH);
    };
    const resize = new ResizeObserver(fitEmail);
    watch(emailColumn, (now, before) => {
      if (before) resize.unobserve(before);
      if (now) {
        resize.observe(now);
        fitEmail();
      }
    });
    onBeforeUnmount(() => resize.disconnect());

    let returnFocusTo: HTMLElement | null = null;

    const template = computed<Template | null>(
      () => store.getters["templates/previewTemplate"]
    );
    const html = computed(() =>
      template.value ? templateHtml(template.value) : ""
    );
    const sectionKinds = computed(
      () => template.value?.sections.map((s) => sectionKind(s.html)) ?? []
    );
    const hasSections = computed(
      () => store.getters["canvas/workspaceComponents"].length > 0
    );

    watch(template, async (now, before) => {
      if (now && !before) {
        returnFocusTo = document.activeElement as HTMLElement | null;
        await nextTick();
        primary.value?.focus();
      } else if (!now && before) {
        returnFocusTo?.focus?.();
        returnFocusTo = null;
      }
    });

    const close = () => store.commit("templates/SET_PREVIEW_TEMPLATE", null);

    const keepFocusInside = (event: KeyboardEvent) => {
      const focusable = Array.from(
        dialog.value?.querySelectorAll<HTMLElement>("button") ?? []
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const finish = () => {
      returnFocusTo = null;
      close();
      if (!inGallery.value) ui.changeComponentItemsStatus(false);
    };

    const primaryAction = () => {
      const t = template.value;
      if (!t) return;
      if (!inGallery.value) return addToCanvas();
      finish();
      startFromTemplate(t);
    };

    const addToCanvas = () => {
      const t = template.value;
      if (!t) return;
      const length = store.getters["canvas/workspaceComponents"].length;
      finish();
      addTemplate(t, length);
      window.scrollTo(0, document.body.scrollHeight);
    };

    const replace = () => {
      const t = template.value;
      if (!t) return;
      finish();
      replaceDesign(t);
      window.scrollTo(0, 0);
    };

    return {
      dialog,
      primary,
      emailColumn,
      emailZoom,
      template,
      html,
      sectionKinds,
      hasSections,
      close,
      inGallery,
      primaryAction,
      keepFocusInside,
      addToCanvas,
      replace,
    };
  },
});
</script>

<style scoped>
.template-preview__backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(30, 31, 38, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
}

/* At most 1040 × 880, and smaller with the window. */
.template-preview {
  display: flex;
  width: min(1040px, 100%);
  height: min(880px, 100%);
  background: #2d3039;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.45);
  outline: none;
  font-family: "DM Sans", sans-serif;
}

.template-preview__email {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  padding: 40px 32px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: #ffffff;
}

/* The email at its own 600px width; its zoom (set in code) fits it to the column. */
.template-preview__email__page {
  width: 600px;
  margin: 0 auto;
  pointer-events: none;
}

.template-preview__info {
  position: relative;
  flex: 0 0 320px;
  display: flex;
  flex-direction: column;
  padding: 32px 28px 28px;
  background: #353843;
  overflow-y: auto;
}

.template-preview__close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: #c2cbd6;
}

.template-preview__close:hover {
  background: #494b57;
}

.template-preview__category {
  color: #848f9f;
  font-size: 12px;
  line-height: 20px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.template-preview__name {
  margin-top: 4px;
  padding-right: 32px;
  color: #ffffff;
  font-size: 24px;
  line-height: 32px;
  font-weight: 700;
}

.template-preview__description {
  margin-top: 8px;
  color: #c2cbd6;
  font-size: 14px;
  line-height: 22px;
}

.template-preview__sections {
  margin-top: 24px;
}

.template-preview__sections__count {
  color: #e1e6ed;
  font-size: 14px;
  font-weight: 500;
}

.template-preview__chips {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.template-preview__chips li {
  padding: 2px 8px;
  border-radius: 4px;
  background: #494b57;
  color: #e1e6ed;
  font-size: 12px;
  line-height: 20px;
}

.template-preview__actions {
  margin-top: auto;
  padding-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.template-preview__button {
  height: 42px;
  border-radius: 4px;
  background: #494b57;
  color: #ffffff;
  font-size: 15px;
  font-weight: 500;
}

.template-preview__button:hover {
  background: #545766;
}

.template-preview__button.primary {
  background: #3e8e1e;
}

.template-preview__button.primary:hover {
  background: #35791a;
}

.template-preview__button.text {
  background: transparent;
  color: #c2cbd6;
}

.template-preview__button.text:hover {
  color: #ffffff;
  background: transparent;
}

/* Narrow windows: the details go under the email, and everything gets tighter. */
@media (max-width: 760px) {
  .template-preview__backdrop {
    padding: 16px;
  }

  .template-preview {
    flex-direction: column;
  }

  .template-preview__email {
    padding: 24px 16px;
  }

  .template-preview__info {
    flex: 0 0 auto;
    max-height: 45%;
    padding: 20px 20px 16px;
  }

  .template-preview__actions {
    padding-top: 16px;
  }
}

.template-preview__button:focus-visible,
.template-preview__close:focus-visible {
  outline: 2px solid #1873cd;
  outline-offset: 2px;
}
</style>
