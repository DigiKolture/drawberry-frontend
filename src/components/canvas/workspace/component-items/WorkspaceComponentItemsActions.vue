<template>
  <!-- data-canvas-chrome: editor UI, skipped by the compiler's measurement. -->
  <div class="workspace__component__item__actions" data-canvas-chrome>
    <div class="workspace__component__actions__top">
      <BaseButtonIcon
        :class="{ active: saveOpen }"
        @click="saveOpen = !saveOpen"
        icon="canvas/workspace/save"
        aria-label="Save section"
        title="★ Save to Workspace"
        :aria-expanded="saveOpen"
      />
      <BaseButtonIcon
        :disabled="disabledButton"
        @click="duplicateProjectComponent"
        icon="canvas/workspace/duplicate"
      />
      <BaseButtonIcon
        :disabled="disabledButton"
        @click="deleteProjectComponent"
        icon="canvas/workspace/delete"
      />
    </div>
    <div class="workspace__component__actions__bottom">
      <BaseButtonIcon
        :disabled="disabledTopModifyPosition"
        @click="modifyComponentPosition(false)"
        icon="arrow/up"
      />
      <BaseButtonIcon
        :disabled="disabledBottomModifyPosition"
        @click="modifyComponentPosition()"
        icon="arrow/down"
      />
    </div>
  </div>
  <SaveSectionPopover
    v-if="saveOpen"
    :section="componentItem"
    @close="saveOpen = false"
  />
</template>
<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import { drag_and_drop } from "@/composables/canvas/drag_and_drop";
import BaseButtonIcon from "@/components/icon/BaseButtonIcon.vue";
import SaveSectionPopover from "@/components/canvas/workspace/component-items/SaveSectionPopover.vue";
import store from "@/store";
import { modifiersProjectActions } from "@/composables/canvas/modifiers/modifiers-project-actions";

export default defineComponent({
  name: "WorkspaceComponentItemsActions",
  components: { BaseButtonIcon, SaveSectionPopover },
  props: {
    projectId: {
      type: String,
      required: true,
    },
    componentItem: {
      type: Object,
      required: true,
    },
    itemIndex: {
      type: Number,
      required: true,
    },
  },
  setup(props) {
    const {
      moveComponentItemPosition,
      upsertComponentItem,
      changeComponentItemPosition,
    } = drag_and_drop();

    const {
      duplicateProjectComponent: duplicateComponent,
      deleteProjectComponent: deleteComponent,
    } = modifiersProjectActions();

    const disabledButton = ref(false);
    const saveOpen = ref(false);

    const workspaceComponents = computed(() => {
      return store.getters["canvas/workspaceComponents"];
    });

    const disabledTopModifyPosition = computed(() => {
      return disabledButton.value || props.itemIndex === 0;
    });

    const disabledBottomModifyPosition = computed(() => {
      return (
        disabledButton.value ||
        props.itemIndex === workspaceComponents.value.length - 1
      );
    });

    const modifyComponentPosition = async (increment = true) => {
      const currentIndex = props.itemIndex;
      const updatedIndex = increment
        ? props.itemIndex + 1
        : props.itemIndex - 1;

      if (increment) {
        await changeComponentItemPosition(currentIndex, updatedIndex, false);
      } else {
        await changeComponentItemPosition(currentIndex, updatedIndex, false);
      }
    };

    const duplicateProjectComponent = async () => {
      disabledButton.value = true;

      duplicateComponent(props.itemIndex, props.itemIndex + 1);

      // const projectComponentItem = workspaceComponents.value[props.itemIndex];

      // store
      //   .dispatch("canvas/duplicateProjectComponent", {
      //     projectComponentItem,
      //     positionIndex: props.itemIndex + 1,
      //   })
      //   .then();

      disabledButton.value = false;
    };

    const deleteProjectComponent = async () => {
      disabledButton.value = true;

      deleteComponent(props.itemIndex);

      disabledButton.value = false;
    };

    return {
      disabledButton,
      saveOpen,
      modifyComponentPosition,
      moveComponentItemPosition,
      upsertComponentItem,
      duplicateProjectComponent,
      deleteProjectComponent,
      disabledTopModifyPosition,
      disabledBottomModifyPosition,
    };
  },
});
</script>
