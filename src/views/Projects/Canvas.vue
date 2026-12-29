<template>
  <CanvasLayout>
    <template v-slot:sidebar>
      <CanvasSidebarNav />
      <CanvasSidebarNavContent />
    </template>
    <template v-slot:workspace>
      <AssistantCanvasStatus />
      <AssistantRevertBanner />
      <WorkspaceComponentItemsContainer />
    </template>
    <template v-slot:panel>
      <CanvasPanel />
    </template>
    <template v-slot:modals>
      <ShareProjectPreviewModal />
      <EmailPreviewModal />
      <ScreenSizeConstraint />
      <UserInitialsDropdown :class="{ open: openUserInitials }" />
      <BrandKitPanel v-if="brandKitPanelOpen" />
    </template>
  </CanvasLayout>
</template>
<script>
import {
  computed,
  defineComponent,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from "vue";
import store from "@/store";
import CanvasLayout from "@/components/layout/CanvasLayout";
import WorkspaceComponentItemsContainer from "@/components/canvas/workspace/component-items/WorkspaceComponentItemsContainer";
import CanvasSidebarNav from "@/components/canvas/sidebar/CanvasSidebarNav";
import CanvasSidebarNavContent from "@/components/canvas/sidebar/CanvasSidebarNavContent";
import CanvasPanel from "@/components/canvas/panel/CanvasPanel";
import ShareProjectPreviewModal from "@/components/canvas/modals/ShareProjectPreviewModal";
import UserInitialsDropdown from "@/components/header/dropdown/UserInitialsDropdown.vue";
import BrandKitPanel from "@/components/brand-kit/BrandKitPanel.vue";
import AssistantCanvasStatus from "@/components/assistant/AssistantCanvasStatus.vue";
import AssistantRevertBanner from "@/components/assistant/AssistantRevertBanner.vue";
import ScreenSizeConstraint from "@/components/canvas/modals/ScreenSizeConstraint.vue";
import {
  CanvasBreakpoints,
  CanvasLoadingState,
  CanvasSaveStatus,
} from "@/store/modules/canvas/types";
import EmailPreviewModal from "@/components/header/preview/EmailPreviewModal.vue";
import { history } from "@/composables/canvas/history";
import { useAddTemplate } from "@/composables/canvas/templates";
import { applyPendingTemplate } from "@/composables/project/start";
import { useRoute } from "vue-router";
import router from "@/router";

export default defineComponent({
  name: "CanvasPage",
  components: {
    AssistantCanvasStatus,
    AssistantRevertBanner,
    BrandKitPanel,
    EmailPreviewModal,
    ScreenSizeConstraint,
    UserInitialsDropdown,
    ShareProjectPreviewModal,
    CanvasPanel,
    CanvasSidebarNav,
    CanvasSidebarNavContent,
    WorkspaceComponentItemsContainer,
    CanvasLayout,
  },

  setup() {
    let intervalId = null;
    let isCallingApi = false;
    const route = useRoute();
    const projectId = route.params.id;

    const { undo, redo, canUndo } = history();
    const { addTemplate } = useAddTemplate();

    const saveStatus = computed(() => {
      return store.getters["canvas/saveStatus"];
    });

    // While the Assistant runs a Turn the backend owns the design: no autosave.
    const assistantLocked = computed(() => store.getters["assistant/locked"]);

    const checkAndUpdate = async () => {
      //Prevent multiple API calls when the previous one is still in progress
      if (
        saveStatus.value !== CanvasSaveStatus.SAVED &&
        !isCallingApi &&
        !assistantLocked.value
      ) {
        isCallingApi = true;
        try {
          await store.dispatch("canvas/updateProjectComponentsAndStyles");
        } catch (error) {
          store.commit("canvas/SET_SAVE_STATUS", CanvasSaveStatus.PAUSED);
        } finally {
          isCallingApi = false;
        }
      }
    };

    onMounted(async () => {
      store.commit("canvas/SET_LOAD_STATE", CanvasLoadingState.IN_PROGRESS);
      store.commit("canvas/SET_BREAKPOINT", CanvasBreakpoints.DESKTOP);

      // Await asynchronous tasks and set project data
      await Promise.all([
        store.dispatch("components/getComponents"),
        // Templates are optional: the Canvas opens without them if they fail to load.
        store.dispatch("templates/getTemplates").catch(() => undefined),
        store.dispatch("canvas/getGoogleFonts"),
        store
          .dispatch("canvas/getProjectComponentItems", projectId)
          .catch(() => {
            router.push("/projects");
          }),
        store.commit("projects/SET_PROJECT_ID", projectId),
        // The editor works without a Brand kit or Saved component items, so a failed
        // load isn't fatal.
        store.dispatch("workspace/fetchBrandKit").catch(() => undefined),
        store
          .dispatch("workspace/fetchSavedComponentItems")
          .catch(() => undefined),
        store.dispatch("assistant/open", projectId).catch(() => undefined),
      ]);

      // A project just started from a Template gets its Sections and styles now.
      applyPendingTemplate(projectId, addTemplate);

      //Set navigated from preview to false after navigation has been handled
      store.commit("canvas/SET_NAVIGATED_FROM_PREVIEW", false);

      // An empty project whose Conversation has begun (its first prompt got a question
      // back, say) opens on the Assistant drawer. One that hasn't opens on the
      // Assistant's prompt on the Canvas, which moves into the drawer on send.
      if (
        store.getters["canvas/designEmpty"] &&
        store.getters["assistant/started"]
      ) {
        store.commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "assistant");
      }

      // Close all right panels and mark as mounted
      store.commit("modals/CLOSE_ALL_RIGHT_PANELS");
      store.commit("canvas/SET_LOAD_STATE", CanvasLoadingState.SUCCESS);
      window.addEventListener("keydown", handleKeyPress);

      intervalId = setInterval(checkAndUpdate, 5000);
    });

    onUnmounted(() => {
      store.commit("workspace/SET_BRAND_KIT_PANEL_OPEN", false);
      store.dispatch("assistant/close");
      window.removeEventListener("keydown", handleKeyPress);
      clearInterval(intervalId);
    });

    const selectedComponent = ref({});

    const project = computed(() => {
      return store.getters["projects/project"];
    });

    const openUserInitials = computed(() => {
      return store.getters["modals/userInitials"];
    });

    const brandKitPanelOpen = computed(
      () => store.getters["workspace/brandKitPanelOpen"]
    );

    // Right after my Turn, Cmd+Z reverts it. Any edit since (one that can be undone, an
    // unsaved change, or the Subject line) makes Cmd+Z an ordinary undo again.
    watch(
      () => [
        canUndo.value,
        saveStatus.value === CanvasSaveStatus.UPDATED,
        project.value?.subjectLine,
      ],
      () => {
        // A Revert preview swaps the design in and out: that isn't an edit.
        if (assistantLocked.value) return;
        if (store.getters["assistant/undoableTurnId"]) {
          store.commit("assistant/SET_UNDOABLE_TURN", null);
        }
      },
      { flush: "sync" }
    );

    const isTyping = (target) =>
      !!target &&
      (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
        target.isContentEditable);

    const handleKeyPress = (event) => {
      if (assistantLocked.value) return;
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        store.commit("canvas/SET_SAVE_STATUS", CanvasSaveStatus.UPDATED);
        store.dispatch("canvas/updateProjectComponentsAndStyles");
        event.preventDefault();
      } else if ((event.ctrlKey || event.metaKey) && event.key === "z") {
        if (event.shiftKey) {
          // CMD/CTRL + SHIFT + Z for redo
          redo();
        } else if (
          !canUndo.value &&
          store.getters["assistant/undoableTurnId"] &&
          !isTyping(event.target)
        ) {
          // Nothing edited since my Turn: undo it whole, through the backend.
          event.preventDefault();
          store.dispatch("assistant/revertLatest");
        } else {
          // CMD/CTRL + Z for undo
          undo();
        }
      }
    };

    return {
      project,
      openUserInitials,
      brandKitPanelOpen,
      selectedComponent,
    };
  },
});
</script>
