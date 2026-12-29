import * as cheerio from "cheerio";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";
import { writeViewStyle } from "@/composables/canvas/elements/view-styles";

/**
 * Writes one style as edited on one view, on any element in a Section, not only the
 * focused one (see view-styles: mobile follows desktop until it's changed on mobile),
 * records it for undo (in `group`, so it undoes with the change that caused it), and
 * redraws the element. A style the element doesn't store yet starts as what its markup
 * says, so undo puts that back.
 */
export const writeElementStyle = (
  componentIndex: number,
  elementId: string,
  style: string,
  value: string,
  breakpoint: string,
  group: string
): boolean => {
  const components: any[] = store.getters["canvas/workspaceComponents"] || [];
  const component = components[componentIndex];
  const element = component?.json?.find((el: any) => el.id === elementId);
  if (!element) return false;

  const styles = element.attributes.style.value;
  const current = styles[style];
  if (current === null || typeof current !== "object") {
    const markup =
      current ??
      (component.html
        ? cheerio.load(component.html)(`[id="${elementId}"]`).css(style) || ""
        : "");
    styles[style] = { [CanvasBreakpoints.DESKTOP]: markup };
  }
  const changes = writeViewStyle(styles[style], style, value, breakpoint);
  if (changes.length === 0) return false;

  for (const change of changes)
    history().updateHistory({
      type: HistoryActionTypes.COMPONENT_STYLE,
      workspaceComponentItemId: component.id,
      elementId,
      modifier: style,
      previousValue: change.previous,
      value: change.next,
      breakpoint: change.view,
      scoped: true,
      group,
    } as any);
  store.commit("canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM", {
    elementId,
    componentIndex,
  });
  return true;
};
