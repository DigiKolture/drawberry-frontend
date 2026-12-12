<template>
  <BaseLayout>
    <section class="canvas__layout">
      <div
        class="canvas__container"
        :class="[
          {
            nav__content__docked: docked,
            has__right__panel: hasWorkspaceComponent && canvasLoaded,
            assistant__open: sidebarNavContent === 'assistant',
            assistant__locked: assistantLocked,
          },
        ]"
      >
        <aside class="canvas__sidebar">
          <div class="canvas__sidebar__container">
            <slot name="sidebar" />
          </div>
        </aside>
        <section
          class="canvas__workspace"
          id="canvas-workspace"
          @click="handleWorkspaceClick"
        >
          <slot name="workspace" />
        </section>
        <section
          v-if="hasWorkspaceComponent && canvasLoaded"
          class="canvas__panel"
          id="canvas-panel"
        >
          <div class="canvas__panel__container">
            <slot name="panel" />
          </div>
        </section>
      </div>
      <slot name="modals" />
    </section>
  </BaseLayout>
</template>

<script lang="ts">
import { computed, defineComponent, onMounted } from "vue";
import BaseLayout from "@/components/layout/BaseLayout.vue";
import { ui } from "@/assets/js/canvas";
import store from "@/store";
import { canvas } from "@/composables/canvas/canvas";
import { focus } from "@/composables/canvas/focus";
import { PANEL_STYLE_TYPE_COLORS } from "@/store/modules/modals/types";
import { showLockNote } from "@/composables/assistant/canvas-lock";

export default defineComponent({
  name: "CanvasLayout",
  components: { BaseLayout },

  setup() {
    onMounted(() => {
      ui.mainIndex();
    });

    const { hasWorkspaceComponent, canvasLoaded } = canvas();
    const { removeFocus, removeCurrentFocus } = focus();

    const styles = computed(() => {
      if (!canvasLoaded.value) {
        return {};
      }
      return {
        backgroundColor: style.value.backgroundColor,
        backgroundImage: `url('${style.value.backgroundImage}')`,
        backgroundSize: "cover",
      };
    });

    const sidebarNavContent = computed(() => {
      return store.getters["canvas/sidebarNavContent"];
    });

    const sidebarDock = computed(() => {
      return store.getters["canvas/sidebarDock"];
    });

    const colorPicker = computed(() => {
      return store.getters["modals/colorPicker"];
    });

    const style = computed(() => {
      return store.getters["canvas/style"];
    });

    const assistantLocked = computed(() => store.getters["assistant/locked"]);

    const docked = computed(() => {
      return sidebarDock.value && sidebarNavContent.value !== null;
    });

    const handleClickEmpty = (e: any) => {
      // Check if the clicked element is within your component or if the clicked element doesnt have an ID
      const workspaceId = [
        "canvas-workspace",
        "canvas-workspace-container",
        // The email's background, either side of the Sections.
        "canvas-workspace-item-cover",
        "canvas-workspace-items-container",
      ];

      const workspaceClasses = ["workspace__component__items__list__item"];
      if (
        workspaceId.includes(e.target.id) ||
        workspaceClasses.some((clas) => e.target.classList.contains(clas))
      ) {
        removeCurrentFocus();
        removeFocus();
        store.commit("assistant/SET_GAP", null);
      }
    };

    // While the Assistant works, the Canvas takes no clicks (see assistant.css): a click
    // lands here and says why, unless it's on the status pill. A Revert preview is
    // read-only too, and its banner already says why.
    const handleWorkspaceClick = (e: MouseEvent) => {
      if (!assistantLocked.value) return handleClickEmpty(e);
      if (store.getters["assistant/preview"]) return;
      if ((e.target as Element).closest(".assistant__pill")) return;
      showLockNote(e);
    };

    return {
      sidebarNavContent,
      assistantLocked,
      sidebarDock,
      canvasLoaded,
      docked,
      PANEL_STYLE_TYPE_COLORS,
      colorPicker,
      styles,
      hasWorkspaceComponent,
      handleWorkspaceClick,
    };
  },
});
</script>

<style></style>
