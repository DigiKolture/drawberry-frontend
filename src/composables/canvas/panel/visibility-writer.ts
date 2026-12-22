import ObjectId from "bson-objectid";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import {
  layerElementIds,
  Visibility,
  visibilityOf,
} from "@/composables/canvas/elements/layer-visibility";

export interface LayerTarget {
  componentItemId: string;
  elementId: string;
}

/**
 * Shows or hides a whole layer: its element and every element it's drawn with, as one
 * undo step, each redrawn on the Canvas. Used by the panel's Display control and the eye
 * in Layers. Returns false when the layer no longer exists.
 */
export const setLayerVisibility = (
  target: LayerTarget,
  value: Visibility
): boolean => {
  const components: any[] = store.getters["canvas/workspaceComponents"] || [];
  const componentIndex = components.findIndex(
    (c: any) => c.id === target.componentItemId
  );
  if (componentIndex < 0) return false;
  const json: any[] = components[componentIndex].json || [];
  const ids = layerElementIds(json, target.elementId);
  if (ids.length === 0) return false;

  const { updateHistory } = history();
  const group = new ObjectId().toHexString();
  for (const id of ids) {
    const element = json.find((el) => el.id === id);
    const previousValue = visibilityOf(element);
    if (previousValue === value) continue;
    updateHistory({
      type: HistoryActionTypes.COMPONENT_CONTENT,
      workspaceComponentItemId: target.componentItemId,
      elementId: id,
      modifier: "visibility",
      previousValue,
      value,
      group,
    } as any);
    element.visibility = value;
    store.commit("canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM", {
      elementId: id,
      componentIndex,
    });
  }
  return true;
};
