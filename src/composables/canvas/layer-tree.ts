import { visibilityOf } from "@/composables/canvas/elements/layer-visibility";
import { reactive } from "vue";

// Builds the Layers panel tree for one Section from its rendered markup.
// Elements the converter folds into a parent (json `parent` set) are not rows;
// their own children are lifted to the nearest row, and the parent row lists
// what it holds ("text + icon").

export type LayerKind =
  | "text"
  | "image"
  | "button"
  | "row"
  | "column"
  | "wrap"
  | "container";

export interface LayerNode {
  id: string;
  jsonIndex: number;
  name: string;
  kind: LayerKind;
  holds: string;
  hidden: boolean;
  children: LayerNode[];
}

const stripSection = (id: string) => id.replace(/^[^_]*_/, "");

export const humanize = (raw: string): string => {
  const words = raw
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/([0-9])([A-Za-z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const layerName = (element: any, parentId?: string): string => {
  if (element.textContent) {
    return String(element.textContent)
      .replace(/<br\s*\/?>/gi, " ")
      .trim();
  }
  let own = stripSection(element.id);
  const parent = parentId ? stripSection(parentId) : "";
  if (parent && own.length > parent.length && own.startsWith(parent)) {
    own = own.slice(parent.length);
  }
  return humanize(own);
};

const styleOf = (node: Element, prop: string): string => {
  const match = (node.getAttribute("style") || "").match(
    new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i")
  );
  return match ? match[1].trim().toLowerCase() : "";
};

const kindOf = (node: Element, element: any, folded: any[]): LayerKind => {
  const tag = node.tagName.toLowerCase();
  if (tag === "img") return "image";
  if (tag === "a" || folded.some((f) => f.tag === "a")) return "button";
  if (element.textContent) return "text";
  if (/flex/.test(styleOf(node, "display"))) {
    if (
      /wrap/.test(styleOf(node, "flex-wrap")) &&
      !/nowrap/.test(styleOf(node, "flex-wrap"))
    )
      return "wrap";
    return /column/.test(styleOf(node, "flex-direction")) ? "column" : "row";
  }
  return "container";
};

/** `view`: the view being edited, whose hidden layers show as hidden. */
export const buildLayerTree = (
  componentItem: any,
  view = "desktop"
): LayerNode[] => {
  const json: any[] = componentItem?.json ?? [];
  const html: string = componentItem?.html ?? "";
  if (!json.length || !html) return [];
  const byId = new Map(json.map((el, i) => [el.id, { el, i }]));
  const doc = new DOMParser().parseFromString(html, "text/html");

  const foldedInto = (id: string) =>
    json
      .filter((el) => el.parent === id)
      .map((el) => ({
        el,
        tag: doc.querySelector(`[id="${el.id}"]`)?.tagName.toLowerCase(),
      }));

  const holdsOf = (folded: { el: any; tag?: string }[]) =>
    folded
      .map(({ el, tag }) =>
        tag === "img"
          ? /icon/i.test(el.id)
            ? "icon"
            : "image"
          : el.textContent
          ? "text"
          : ""
      )
      .filter(Boolean)
      .join(" + ");

  const walk = (node: Element, parentId?: string): LayerNode[] => {
    const out: LayerNode[] = [];
    for (const child of Array.from(node.children)) {
      const hit = child.id ? byId.get(child.id) : undefined;
      if (!hit || hit.i === 0 || hit.el.parent) {
        out.push(...walk(child, parentId));
        continue;
      }
      const folded = foldedInto(hit.el.id);
      out.push({
        id: hit.el.id,
        jsonIndex: hit.i,
        name: layerName(hit.el, parentId),
        kind: kindOf(child, hit.el, folded),
        holds: holdsOf(folded),
        hidden: visibilityOf(hit.el, view) !== "show",
        children: walk(child, hit.el.id),
      });
    }
    return out;
  };

  const root = doc.querySelector(`[id="${json[0].id}"]`);
  return root ? walk(root) : [];
};

export const LAYER_ICONS: Record<LayerKind, string> = {
  text: "canvas/sidebar/layers/text",
  image: "canvas/sidebar/layers/image",
  button: "canvas/sidebar/layers/button",
  row: "canvas/sidebar/layers/layout-row",
  column: "canvas/sidebar/layers/layout-column",
  wrap: "canvas/sidebar/layers/layout-wrap",
  container: "canvas/sidebar/layers/container",
};

export interface LayerRow {
  node: LayerNode;
  depth: number;
}

// Rows in view: a node's children show only while its id is in `expanded`.
export const visibleLayerRows = (
  nodes: LayerNode[],
  expanded: Set<string>,
  depth = 1,
  out: LayerRow[] = []
): LayerRow[] => {
  for (const node of nodes) {
    out.push({ node, depth });
    if (node.children.length && expanded.has(node.id)) {
      visibleLayerRows(node.children, expanded, depth + 1, out);
    }
  }
  return out;
};

// Ids from the top of the Section down to `id`, inclusive; [] when absent.
export const layerPath = (nodes: LayerNode[], id: string): string[] => {
  for (const node of nodes) {
    if (node.id === id) return [id];
    const below = layerPath(node.children, id);
    if (below.length) return [node.id, ...below];
  }
  return [];
};

// Every id with children, for Alt-click "expand all below".
export const layerBranchIds = (nodes: LayerNode[]): string[] =>
  nodes.flatMap((n) =>
    n.children.length ? [n.id, ...layerBranchIds(n.children)] : []
  );

// Which element rows are open, shared by every Section in the panel.
export const expandedLayers = reactive(new Set<string>());
