import { computed, nextTick, ref, watch } from "vue";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import { HistoryActionTypes } from "@/store/modules/history/types";
import store from "@/store";
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";
import {
  canvasElement,
  layoutPreview,
} from "@/composables/canvas/panel/layout-preview";
import { displayedStyle } from "@/composables/canvas/panel/displayed-style";

export function modifiersUpdater(
  props: any,
  name: string,
  type = HistoryActionTypes.COMPONENT_STYLE
) {
  const { getTargetElement, updateAttribute, updateStyle, updateContent } =
    modifiers();
  const breakpoint = computed(() => store.getters["canvas/breakpoint"]);

  const targetElement = computed(() =>
    getTargetElement(props.childId, props.childIndex)
  );

  // What the element is drawn with on the Canvas, for a style it doesn't store (backlog 22):
  // read once the Canvas has redrawn after a change, a selection or a switch of view.
  const drawn = ref<string | undefined>(undefined);
  if (type === HistoryActionTypes.COMPONENT_STYLE) {
    const readDrawn = () => {
      const id = targetElement.value?.id;
      const el = id
        ? canvasElement(store.getters["canvas/focusedIndex"], id)
        : null;
      drawn.value = el ? displayedStyle(getComputedStyle(el), name) : undefined;
    };
    watch(
      () => [
        targetElement.value?.id,
        breakpoint.value,
        store.getters["canvas/workspaceComponents"]?.[
          store.getters["canvas/focusedIndex"]
        ]?.html,
        layoutPreview.tick,
      ],
      () => nextTick(readDrawn),
      { immediate: true }
    );
  }

  // COMPONENT_STYLE reads the view being edited; mobile without its own value reads
  // desktop's. Writes follow view-styles: mobile follows desktop until changed on mobile.
  const modifier = computed({
    get: () => {
      if (type === HistoryActionTypes.COMPONENT_STYLE) {
        // A style the element doesn't store yet reads as what it's drawn with.
        // "" is stored by undo for a style the markup doesn't set: nothing stored either.
        const stored = styleValueAt(
          targetElement.value?.attributes.style.value[name],
          breakpoint.value
        );
        return stored === undefined || stored === null || stored === ""
          ? drawn.value
          : stored;
      } else if (type === HistoryActionTypes.COMPONENT_ATTRIBUTE) {
        return targetElement.value?.attributes[name]?.value;
      } else if (type === HistoryActionTypes.COMPONENT_CONTENT) {
        return targetElement.value[name];
      }
      return "";
    },
    set: (newVal) => {
      if (type === HistoryActionTypes.COMPONENT_STYLE) {
        // A field echoing what it shows isn't an edit: storing it would mark the design
        // changed and add an undo step for nothing.
        if (newVal === modifier.value) return;
        updateStyle(name, newVal, props.childIndex);
      } else if (type === HistoryActionTypes.COMPONENT_ATTRIBUTE) {
        updateAttribute(name, newVal, props.childIndex).then();
      } else if (type === HistoryActionTypes.COMPONENT_CONTENT) {
        if (newVal === modifier.value) return;
        updateContent(name, newVal, props.childIndex).then();
      }
    },
  });

  watch(targetElement.value, (newElement) => {
    if (type === HistoryActionTypes.COMPONENT_STYLE) {
      // Nothing to sync for a style the element doesn't store; writing it back would record
      // an undo step and store `undefined`.
      const value = styleValueAt(
        newElement?.attributes.style.value[name],
        breakpoint.value
      );
      if (value === undefined || value === null || value === "") return;
      modifier.value = value;
    } else if (type === HistoryActionTypes.COMPONENT_ATTRIBUTE) {
      modifier.value = newElement?.attributes[name]?.value;
    } else if (type === HistoryActionTypes.COMPONENT_CONTENT) {
      modifier.value = newElement[name];
    }
  });

  return {
    modifier,
  };
}
