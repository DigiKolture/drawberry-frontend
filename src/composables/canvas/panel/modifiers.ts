import { computed } from "vue";
import * as cheerio from "cheerio";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import {
  BREAKPOINT_SCOPED_STYLES,
  CanvasBreakpoints,
} from "@/store/modules/canvas/types";

export function modifiers() {
  const { updateHistory } = history();

  const focusedElement = computed(() => {
    return store.getters["canvas/focusedElement"];
  });

  const workspaceComponents = computed(() => {
    return store.getters["canvas/workspaceComponents"];
  });

  const focusedIndex = computed(() => {
    return store.getters["canvas/focusedIndex"];
  });

  const breakpoint = computed(() => store.getters["canvas/breakpoint"]);

  const focusedChildrenElements = computed(
    () => store.getters["canvas/focusedChildrenElements"]
  );
  const getTargetElement = (childId: string, childIndex: number) =>
    childId ? focusedChildrenElements.value[childIndex] : focusedElement.value;

  /** The value the Section's saved markup gives `style` on an element, or "". */
  const markupStyle = (elementId: string, style: string): string => {
    const html = workspaceComponents.value?.[focusedIndex.value]?.html;
    if (!html) return "";
    return cheerio.load(html)(`[id="${elementId}"]`).css(style) || "";
  };

  /**
   * Makes sure the element stores `style` per breakpoint, so it can be read and written. A plain
   * value is copied to each breakpoint. A style it doesn't store yet starts as what its markup
   * says (or "" if nothing), so undo puts that back: the Canvas reads a stored "" as "remove
   * this style", which would strip a value the component sets only in its markup.
   */
  const ensureStyleEntry = (element: any, style: string) => {
    const styles = element.attributes.style.value;
    const current = styles[style];
    if (current !== null && typeof current === "object") return;
    const value = current ?? markupStyle(element.id, style);
    styles[style] = Object.fromEntries(
      Object.values(CanvasBreakpoints).map((bp) => [bp, value])
    );
  };

  /**
   * @param historyGroup changes made with the same group are undone and redone together
   * @param atBreakpoint the breakpoint to write a breakpoint-scoped style to, when it isn't
   * the one being edited
   */
  const updateStyle = (
    style: string,
    value: string | number,
    childIndex = -1,
    historyGroup?: string,
    atBreakpoint?: string
  ) => {
    const syncAcrossBreakpoints = !BREAKPOINT_SCOPED_STYLES.has(style);
    const bp = atBreakpoint ?? breakpoint.value;
    ensureStyleEntry(
      childIndex === -1
        ? focusedElement.value
        : focusedChildrenElements.value[childIndex],
      style
    );

    if (childIndex === -1) {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_STYLE,
        workspaceComponentItemId:
          workspaceComponents.value[focusedIndex.value].id,
        elementId: focusedElement.value.id,
        modifier: style,
        previousValue: focusedElement.value.attributes.style.value[style][bp],
        value,
        breakpoint: bp,
        group: historyGroup,
      });
      if (syncAcrossBreakpoints) {
        Object.values(CanvasBreakpoints).forEach((bp) => {
          focusedElement.value.attributes.style.value[style][bp] = value;
        });
      } else {
        focusedElement.value.attributes.style.value[style][bp] = value;
      }
      store.dispatch("canvas/updateFocusedElement", focusedElement.value);
    } else {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_STYLE,
        workspaceComponentItemId:
          workspaceComponents.value[focusedIndex.value].id,
        elementId: focusedChildrenElements.value[childIndex].id,
        modifier: style,
        previousValue:
          focusedChildrenElements.value[childIndex].attributes.style.value[
            style
          ][bp],
        value,
        breakpoint: bp,
        group: historyGroup,
      });
      if (syncAcrossBreakpoints) {
        Object.values(CanvasBreakpoints).forEach((bp) => {
          focusedChildrenElements.value[childIndex].attributes.style.value[
            style
          ][bp] = value;
        });
      } else {
        focusedChildrenElements.value[childIndex].attributes.style.value[style][
          bp
        ] = value;
      }

      store.dispatch(
        "canvas/updateFocusedElement",
        focusedChildrenElements.value[childIndex]
      );
    }
  };

  const updateAttribute = async (
    modifier: string,
    value: string,
    childIndex = -1
  ) => {
    if (childIndex === -1) {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_ATTRIBUTE,
        workspaceComponentItemId:
          workspaceComponents.value[focusedIndex.value].id,
        elementId: focusedElement.value.id,
        modifier,
        previousValue: focusedElement.value.attributes[modifier].value,
        value,
      });
      focusedElement.value.attributes[modifier].value = value;
      await store.dispatch("canvas/updateFocusedElement", focusedElement.value);
    } else {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_ATTRIBUTE,
        workspaceComponentItemId:
          workspaceComponents.value[focusedIndex.value].id,
        elementId: focusedChildrenElements.value[childIndex].id,
        modifier,
        previousValue:
          focusedChildrenElements.value[childIndex].attributes[modifier].value,
        value,
      });
      focusedChildrenElements.value[childIndex].attributes[modifier].value =
        value;
      await store.dispatch(
        "canvas/updateFocusedElement",
        focusedChildrenElements.value[childIndex]
      );
    }
  };

  const updateContent = async (
    modifier: string,
    value: string,
    childIndex = -1
  ) => {
    if (childIndex === -1) {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_CONTENT,
        workspaceComponentItemId:
          workspaceComponents.value[focusedIndex.value].id,
        elementId: focusedElement.value.id,
        modifier,
        previousValue: focusedElement.value[modifier],
        value,
      });
      focusedElement.value[modifier] = value;
      store
        .dispatch("canvas/updateFocusedElement", focusedElement.value)
        .then();
    } else {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_CONTENT,
        workspaceComponentItemId:
          workspaceComponents.value[focusedIndex.value].id,
        elementId: focusedElement.value.id,
        modifier,
        previousValue: focusedChildrenElements.value[childIndex][modifier],
        value,
      });
      focusedChildrenElements.value[childIndex][modifier] = value;
      store
        .dispatch(
          "canvas/updateFocusedElement",
          focusedChildrenElements.value[childIndex]
        )
        .then();
    }
  };

  return {
    focusedElement,
    focusedChildrenElements,
    getTargetElement,
    updateStyle,
    updateAttribute,
    updateContent,
  };
}
