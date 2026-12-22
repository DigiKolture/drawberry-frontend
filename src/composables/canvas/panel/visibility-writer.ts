import ObjectId from "bson-objectid";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import {
  hasOwnMobileVisibility,
  layerElementIds,
  Visibility,
  visibilityOf,
} from "@/composables/canvas/elements/layer-visibility";
import { textGroupToFill } from "@/composables/canvas/elements/text-group-fill";
import {
  widthStyles,
  SIZING_STYLES,
} from "@/composables/canvas/panel/child-sizing";
import { writeElementStyle } from "@/composables/canvas/elements/style-writer";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";

export interface LayerTarget {
  componentItemId: string;
  elementId: string;
}

/** The Section and the elements a layer is drawn with, or null if it no longer exists. */
const findLayer = (target: LayerTarget) => {
  const components: any[] = store.getters["canvas/workspaceComponents"] || [];
  const componentIndex = components.findIndex(
    (c: any) => c.id === target.componentItemId
  );
  if (componentIndex < 0) return null;
  const json: any[] = components[componentIndex].json || [];
  const ids = layerElementIds(json, target.elementId);
  if (ids.length === 0) return null;
  return { components, componentIndex, json, ids };
};

/**
 * Writes `field` (desktop's `visibility`, or mobile's own `mobileVisibility`) on every
 * element of a layer, each one undo entry in `group`, and redraws them. `null` clears
 * mobile's own value, so mobile follows desktop again.
 */
const writeField = (
  target: LayerTarget,
  found: NonNullable<ReturnType<typeof findLayer>>,
  field: "visibility" | "mobileVisibility",
  value: Visibility | null,
  group: string
) => {
  const { updateHistory } = history();
  for (const id of found.ids) {
    const element = found.json.find((el) => el.id === id);
    const previousValue =
      field === "visibility"
        ? visibilityOf(element)
        : hasOwnMobileVisibility(element)
        ? element.mobileVisibility
        : null;
    if (previousValue === value) continue;
    updateHistory({
      type: HistoryActionTypes.COMPONENT_CONTENT,
      workspaceComponentItemId: target.componentItemId,
      elementId: id,
      modifier: field,
      previousValue,
      value,
      group,
    } as any);
    if (value === null) delete element[field];
    else element[field] = value;
    store.commit("canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM", {
      elementId: id,
      componentIndex: found.componentIndex,
    });
  }
};

/**
 * Shows or hides a whole layer: its element and every element it's drawn with, as one
 * undo step, each redrawn on the Canvas. Used by the panel's Display control and the eye
 * in Layers. Returns false when the layer no longer exists.
 *
 * Per view (backlog 13): normally it shows or hides the layer on both views. When mobile
 * has its own visibility for the layer ("On this view only"), it changes only the view
 * being edited, `view`.
 *
 * Hiding it can leave its text group hugging what's left; the group then fills its column
 * in the same undo step, on the views it's hidden on (see text-group-fill).
 */
export const setLayerVisibility = (
  target: LayerTarget,
  value: Visibility,
  view: string = CanvasBreakpoints.DESKTOP
): boolean => {
  const found = findLayer(target);
  if (!found) return false;
  const layer = found.json.find((el) => el.id === target.elementId);
  const own = hasOwnMobileVisibility(layer);
  const group = new ObjectId().toHexString();
  if (own && view === CanvasBreakpoints.MOBILE)
    writeField(target, found, "mobileVisibility", value, group);
  else {
    writeField(target, found, "visibility", value, group);
    if (!own) writeField(target, found, "mobileVisibility", null, group);
  }

  if (value === "none") {
    const views = Object.values(CanvasBreakpoints).filter(
      (v) => visibilityOf(layer, v) === "none"
    );
    const fill = textGroupToFill(
      found.components[found.componentIndex].html,
      found.json,
      found.ids,
      views
    );
    if (fill) {
      for (const { breakpoint, axis } of fill.breakpoints) {
        const styles = widthStyles("fill", axis);
        for (const key of SIZING_STYLES)
          writeElementStyle(
            found.componentIndex,
            fill.groupId,
            key,
            styles[key],
            breakpoint,
            group
          );
      }
    }
  }
  return true;
};

/**
 * "On this view only": on, mobile keeps the layer's current visibility as its own, so
 * showing or hiding it on one view leaves the other alone. Off, mobile follows desktop
 * again. One undo step; nothing changes on screen when it's turned on.
 */
export const setLayerViewOnly = (target: LayerTarget, on: boolean): boolean => {
  const found = findLayer(target);
  if (!found) return false;
  const layer = found.json.find((el) => el.id === target.elementId);
  const value = on ? visibilityOf(layer, CanvasBreakpoints.MOBILE) : null;
  writeField(
    target,
    found,
    "mobileVisibility",
    value,
    new ObjectId().toHexString()
  );
  return true;
};
