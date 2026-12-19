import { reactive } from "vue";

// Live feedback on the Canvas while a Flex layout control is in use. Nothing here touches the
// stored design: previews change the live DOM only and are always cleared before a change is
// committed (the commit re-renders the Section from its data).

/** TESTING: how the Canvas preview looks, picked from the testing strip in the Flex layout group. */
export type CanvasPreviewColor = "off" | "grey" | "orange";
export const CANVAS_PREVIEW_COLORS: CanvasPreviewColor[] = [
  "off",
  "grey",
  "orange",
];

const STORAGE_KEY = "drawberry:flex-layout-canvas-preview";

const readColor = (): CanvasPreviewColor => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (CANVAS_PREVIEW_COLORS.includes(stored as CanvasPreviewColor))
      return stored as CanvasPreviewColor;
  } catch {
    // Storage unavailable: use the default.
  }
  return "orange";
};

export const layoutPreview = reactive({
  color: readColor(),
  /** True while the gap field is hovered, focused or dragged: the Canvas marks the gaps. */
  showGaps: false,
  /** Bumped whenever the live DOM is previewed, so overlays measure again. */
  tick: 0,
});

export const canvasElement = (
  componentIndex: number,
  elementId: string
): HTMLElement | null => {
  const container = document.getElementById(
    `workspace-component-item-${componentIndex}`
  );
  if (!container || typeof CSS === "undefined") return null;
  return container.querySelector<HTMLElement>(`#${CSS.escape(elementId)}`);
};

let previewed: { el: HTMLElement; original: Record<string, string> } | null =
  null;

/** Shows styles on the Canvas element without storing them. */
export const previewStyles = (
  componentIndex: number,
  elementId: string,
  styles: Record<string, string>
) => {
  const el = canvasElement(componentIndex, elementId);
  if (!el) return;
  if (previewed?.el !== el) {
    clearStylePreview();
    previewed = { el, original: {} };
  }
  for (const [property, value] of Object.entries(styles)) {
    if (!(property in previewed.original))
      previewed.original[property] = el.style.getPropertyValue(property);
    el.style.setProperty(property, value);
  }
  layoutPreview.tick++;
};

/** Puts the previewed element back the way the stored design draws it. */
export const clearStylePreview = () => {
  if (!previewed) return;
  const { el, original } = previewed;
  for (const [property, value] of Object.entries(original)) {
    if (value) el.style.setProperty(property, value);
    else el.style.removeProperty(property);
  }
  previewed = null;
  layoutPreview.tick++;
};

export const setCanvasPreviewColor = (color: CanvasPreviewColor) => {
  layoutPreview.color = color;
  if (color === "off") clearStylePreview();
  try {
    localStorage.setItem(STORAGE_KEY, color);
  } catch {
    // Not remembered across reloads; still applies now.
  }
};
