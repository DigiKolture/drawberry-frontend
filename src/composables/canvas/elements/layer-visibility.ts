// One layer, one visibility (backlog 09).
//
// A layer in the Layers panel can be drawn with more than one element: a social icon is
// the image plus the link around it, a logo the same, a button its link plus its label.
// The layer's own element lists the others in `children`, and each of them points back
// with `parent`. Hiding the layer has to hide all of them: hiding only the image left the
// link in the row at 0px wide, so the row's gap was counted on both sides of it.
//
// No store, no DOM: used by the panel and Layers writers and by the Canvas when it draws.

export type Visibility = "show" | "ghost" | "none";

// Per view (backlog 13): `visibility` is desktop's, and mobile's too unless the element
// has `mobileVisibility`, mobile's own ("On this view only" in the Display control).

/** An element's visibility on a view; one that never stored it is shown. */
export const visibilityOf = (element: any, view = "desktop"): Visibility => {
  if (view === "mobile" && hasOwnMobileVisibility(element))
    return element.mobileVisibility as Visibility;
  return (element?.visibility as Visibility) || "show";
};

/** Whether mobile shows or hides this element on its own, apart from desktop. */
export const hasOwnMobileVisibility = (element: any): boolean =>
  element?.mobileVisibility !== undefined && element?.mobileVisibility !== null;

/** The ids of the elements a layer is drawn with: its own element first. */
export const layerElementIds = (json: any[], layerId: string): string[] => {
  const layer = json.find((el) => el.id === layerId);
  if (!layer) return [];
  const ids = new Set<string>([layerId]);
  (layer.children || []).forEach((id: string) => ids.add(id));
  json.forEach((el) => {
    if (el.parent === layerId) ids.add(el.id);
  });
  return [...ids].filter((id) => json.some((el) => el.id === id));
};

/**
 * Makes every grouped element take its layer's visibility, so Sections saved while only
 * part of a layer was hidden (or after an undo that restored only part) draw as one again.
 * The layer's own element wins: it's what Layers and the panel show. Returns the elements
 * it changed.
 */
export const syncGroupedVisibility = (json: any[]): any[] => {
  const byId = new Map<string, any>(json.map((el) => [el.id, el]));
  const changed: any[] = [];
  for (const el of json) {
    if (typeof el.parent !== "string") continue;
    const layer = byId.get(el.parent);
    if (!layer) continue;
    let differs = false;
    const value = visibilityOf(layer);
    if (visibilityOf(el) !== value) {
      el.visibility = value;
      differs = true;
    }
    const own = hasOwnMobileVisibility(layer) ? layer.mobileVisibility : null;
    if ((hasOwnMobileVisibility(el) ? el.mobileVisibility : null) !== own) {
      if (own === null) delete el.mobileVisibility;
      else el.mobileVisibility = own;
      differs = true;
    }
    if (differs) changed.push(el);
  }
  return changed;
};
