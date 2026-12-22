<template>
  <PanelStyle :modifier="name" title="Display">
    <BaseSegmentedControl
      :model-value="modifier"
      :options="alignOptions"
      label="Display"
      size="small"
      @update:model-value="changeVisibility"
    />
    <div class="visibility__view-only">
      <span id="visibility-view-only-label">On this view only</span>
      <button
        type="button"
        role="switch"
        class="panel__switch"
        :aria-checked="viewOnly ? 'true' : 'false'"
        aria-labelledby="visibility-view-only-label"
        @click="toggleViewOnly"
      >
        <span class="panel__switch__knob" aria-hidden="true" />
      </button>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import store from "@/store";
import {
  hasOwnMobileVisibility,
  Visibility,
  visibilityOf,
} from "@/composables/canvas/elements/layer-visibility";
import {
  setLayerViewOnly,
  setLayerVisibility,
} from "@/composables/canvas/panel/visibility-writer";

export default defineComponent({
  name: "VisibilityStyle",
  components: { PanelStyle, BaseSegmentedControl },

  setup() {
    const name = "visibility";
    const focusedElement = computed(
      () => store.getters["canvas/focusedElement"]
    );
    const breakpoint = computed(() => store.getters["canvas/breakpoint"]);
    const modifier = computed(() =>
      visibilityOf(focusedElement.value, breakpoint.value)
    );
    // On: showing or hiding it here leaves the other view alone (backlog 13).
    const viewOnly = computed(() =>
      hasOwnMobileVisibility(focusedElement.value)
    );

    const alignOptions = [
      {
        icon: "canvas/panel/styles/visibility/show",
        value: "show",
        label: "Visible",
      },
      {
        icon: "canvas/panel/styles/visibility/ghost",
        value: "ghost",
        label: "Hidden, keeps its space",
      },
      {
        icon: "canvas/panel/styles/visibility/none",
        value: "none",
        label: "Hidden, takes no space",
      },
    ];

    // The whole layer (the element and what it's drawn with, such as the link around an
    // icon) changes together, as one undo step.
    const changeVisibility = (option: Visibility) => {
      const index = store.getters["canvas/focusedIndex"];
      const component = store.getters["canvas/workspaceComponents"]?.[index];
      if (!component || !focusedElement.value) return;
      setLayerVisibility(
        { componentItemId: component.id, elementId: focusedElement.value.id },
        option,
        breakpoint.value
      );
    };

    const toggleViewOnly = () => {
      const index = store.getters["canvas/focusedIndex"];
      const component = store.getters["canvas/workspaceComponents"]?.[index];
      if (!component || !focusedElement.value) return;
      setLayerViewOnly(
        { componentItemId: component.id, elementId: focusedElement.value.id },
        !viewOnly.value
      );
    };

    return {
      name,
      alignOptions,
      modifier,
      changeVisibility,
      viewOnly,
      toggleViewOnly,
    };
  },
});
</script>
<style scoped>
.visibility__view-only {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11px;
  line-height: 14px;
  color: var(--color-grey-15);
}
</style>
