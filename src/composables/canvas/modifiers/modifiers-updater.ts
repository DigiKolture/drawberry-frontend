import { computed, watch } from "vue";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import { HistoryActionTypes } from "@/store/modules/history/types";
import store from "@/store";
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";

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

  // COMPONENT_STYLE reads the breakpoint being edited. Writes go to that breakpoint only for
  // BREAKPOINT_SCOPED_STYLES; every other style is kept in sync across breakpoints.
  const modifier = computed({
    get: () => {
      if (type === HistoryActionTypes.COMPONENT_STYLE) {
        // A style the element doesn't store yet reads as undefined.
        return styleValueAt(
          targetElement.value?.attributes.style.value[name],
          breakpoint.value
        );
      } else if (type === HistoryActionTypes.COMPONENT_ATTRIBUTE) {
        return targetElement.value?.attributes[name]?.value;
      } else if (type === HistoryActionTypes.COMPONENT_CONTENT) {
        return targetElement.value[name];
      }
      return "";
    },
    set: (newVal) => {
      if (type === HistoryActionTypes.COMPONENT_STYLE) {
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
      if (value === undefined) return;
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
