import { writeViewStyle } from "@/composables/canvas/elements/view-styles";
import * as cheerio from "cheerio";
import ObjectId from "bson-objectid";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";
import { styleValueAt } from "@/composables/canvas/modifiers/style-value";
import {
  BackgroundImage,
  DEFAULT_PLACEMENT,
  readBackgroundImage,
  writeBackgroundImage,
} from "@/composables/canvas/panel/background-image";

/** The element whose background image is read or written, by id. */
export interface BackgroundTarget {
  componentItemId: string;
  elementId: string;
}

const find = (target: BackgroundTarget) => {
  const components: any[] = store.getters["canvas/workspaceComponents"] || [];
  const componentIndex = components.findIndex(
    (c: any) => c.id === target.componentItemId
  );
  if (componentIndex < 0) return null;
  const component = components[componentIndex];
  const element = (component.json || []).find(
    (el: any) => el.id === target.elementId
  );
  if (!element?.attributes?.style) return null;
  return { componentIndex, component, element };
};

/** The element's styles as one value each (desktop: background images aren't per view). */
const flatStyles = (element: any): Record<string, string | undefined> =>
  Object.fromEntries(
    Object.entries(element.attributes.style.value || {}).map(([key, value]) => [
      key,
      styleValueAt(value, CanvasBreakpoints.DESKTOP),
    ])
  );

/** The element's background image as the panel shows it. */
export const backgroundImageOf = (element: any): BackgroundImage =>
  element?.attributes?.style
    ? readBackgroundImage(
        flatStyles(element),
        element.attributes.background?.value
      )
    : { url: "", visible: true };

/**
 * Give an element a background image (or remove / turn it off) as one undo step. Writes
 * the CSS style on every breakpoint, keeps a cell's `background` attribute in step, and
 * re-renders the element. Works on any element by id, focused or not, so a finished upload
 * lands where it was started. Returns false when the element no longer exists.
 */
export const setBackgroundImage = (
  target: BackgroundTarget,
  image: BackgroundImage
): boolean => {
  const found = find(target);
  if (!found) return false;
  const { element, component, componentIndex } = found;
  const { updateHistory } = history();
  const group = new ObjectId().toHexString();
  const styles = element.attributes.style.value;
  // What the element shows now: its stored styles, plus placement its markup sets that
  // isn't stored yet (so a markup "top" isn't replaced by the default "center").
  const markupCss = (key: string): string | undefined =>
    component.html
      ? cheerio.load(component.html)(`[id="${element.id}"]`).css(key)
      : undefined;
  const shown = flatStyles(element);
  for (const key of Object.keys(DEFAULT_PLACEMENT)) {
    if (!shown[key]) shown[key] = markupCss(key) || undefined;
  }
  const writes = writeBackgroundImage(image, shown);

  for (const [key, value] of Object.entries(writes)) {
    const current = styles[key];
    if (current === null || typeof current !== "object") {
      // A style the element doesn't store yet starts as what its markup says, so undo
      // puts that back (a stored "" would remove it).
      const markup = current ?? markupCss(key) ?? "";
      styles[key] = { [CanvasBreakpoints.DESKTOP]: markup };
    }
    // One value for both views (see view-styles).
    for (const change of writeViewStyle(
      styles[key],
      key,
      value ?? "",
      CanvasBreakpoints.DESKTOP
    ))
      updateHistory({
        type: HistoryActionTypes.COMPONENT_STYLE,
        workspaceComponentItemId: target.componentItemId,
        elementId: element.id,
        modifier: key,
        previousValue: change.previous,
        value: change.next,
        breakpoint: change.view,
        scoped: true,
        group,
      } as any);
  }

  // The Canvas draws a cell's `background` attribute over its style: keep it in step.
  const attribute = element.attributes.background;
  if (attribute) {
    const value = image.visible ? image.url : "";
    if ((attribute.value ?? "") !== value) {
      updateHistory({
        type: HistoryActionTypes.COMPONENT_ATTRIBUTE,
        workspaceComponentItemId: target.componentItemId,
        elementId: element.id,
        modifier: "background",
        previousValue: attribute.value ?? "",
        value,
        group,
      } as any);
      attribute.value = value;
    }
  }

  store.commit("canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM", {
    elementId: element.id,
    componentIndex,
  });
  return true;
};

/** Show an image on the Canvas only (not saved): the local preview of an upload. */
export const previewBackgroundImage = (
  target: BackgroundTarget,
  url: string | null
): void => {
  const found = find(target);
  if (!found?.component.html) return;
  const $ = cheerio.load(found.component.html);
  const el = $(`[id="${target.elementId}"]`);
  if (el.length === 0) return;
  if (url) {
    el.css("background-image", `url('${url}')`);
    if (el.attr("background") !== undefined) el.attr("background", url);
  } else {
    // Back to what's saved.
    const saved = backgroundImageOf(found.element);
    el.css(
      "background-image",
      saved.url && saved.visible ? `url('${saved.url}')` : ""
    );
    if (el.attr("background") !== undefined)
      el.attr("background", found.element.attributes.background?.value ?? "");
  }
  found.component.html = $.html();
};
