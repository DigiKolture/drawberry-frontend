import * as cheerio from "cheerio";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";

/**
 * Writes one style on one breakpoint of any element in a Section, not only the focused one,
 * records it for undo (in `group`, so it undoes with the change that caused it), and
 * redraws the element. A style the element doesn't store yet starts as what its markup
 * says on every breakpoint, so undo puts that back.
 *
 * The undo is scoped to the breakpoint, also for styles the panel keeps in sync across
 * breakpoints (text-align): this writes only one.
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
    styles[style] = Object.fromEntries(
      Object.values(CanvasBreakpoints).map((bp) => [bp, markup])
    );
  }
  const previousValue = styles[style][breakpoint];
  if (previousValue === value) return false;

  history().updateHistory({
    type: HistoryActionTypes.COMPONENT_STYLE,
    workspaceComponentItemId: component.id,
    elementId,
    modifier: style,
    previousValue,
    value,
    breakpoint: breakpoint as CanvasBreakpoints,
    scoped: true,
    group,
  } as any);
  styles[style][breakpoint] = value;
  store.commit("canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM", {
    elementId,
    componentIndex,
  });
  return true;
};
