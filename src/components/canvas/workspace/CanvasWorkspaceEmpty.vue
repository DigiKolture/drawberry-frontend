<template>
  <div
    class="canvas__workspace__empty__container"
    @drop="dropComponent($event, 0, projectId)"
    @dragover="handleDragOver"
    @dragover.prevent
    @dragenter.prevent
  >
    <WorkspaceComponentDropSkeleton v-if="dropLoading || dropLoadingState" />

    <AssistantStartPrompt v-else-if="showStartPrompt" />

    <div v-else class="canvas__workspace__empty">
      <p>
        Hit the <span>+</span> button to <span>drag and drop</span> components
        from the component panel
      </p>
      <button @click="openSidebar">
        <BaseIcon icon="add" />
      </button>
    </div>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import BaseIcon from "../../icon/BaseIcon.vue";
import store from "@/store";
import { drag_and_drop } from "@/composables/canvas/drag_and_drop";
import WorkspaceComponentDropSkeleton from "@/components/canvas/workspace/utilities/WorkspaceComponentDropSkeleton.vue";
import { ui } from "@/assets/js/canvas";
import AssistantStartPrompt from "@/components/assistant/AssistantStartPrompt.vue";

export default defineComponent({
  name: "CanvasWorkspaceEmpty",
  components: {
    AssistantStartPrompt,
    WorkspaceComponentDropSkeleton,
    BaseIcon,
  },
  props: {
    projectId: {
      type: String,
      required: true,
    },
  },

  setup() {
    const { upsertComponentItem } = drag_and_drop();

    const dropLoading = ref(false);

    const dropLoadingState = computed(() => {
      return store.getters["canvas/dropLoading"];
    });

    // A new project opens on the Assistant's prompt, until its Conversation begins (a
    // vague first prompt gets a question back, answered in the drawer). Component items
    // can still be dropped onto it.
    const showStartPrompt = computed<boolean>(
      () =>
        store.getters["assistant/loaded"] &&
        !store.getters["assistant/started"] &&
        !store.getters["assistant/locked"]
    );

    const openSidebar = () => {
      store.commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "add_component");
    };

    const handleDragOver = () => {
      ui.changeComponentItemsStatus(false);
    };

    const dropComponent = async (
      event: Event,
      itemIndex: number,
      projectId: string
    ) => {
      dropLoading.value = true;
      await upsertComponentItem(event, itemIndex, projectId);
      dropLoading.value = false;
    };

    return {
      showStartPrompt,
      dropLoading,
      openSidebar,
      dropComponent,
      dropLoadingState,
      handleDragOver,
    };
  },
});
</script>
