import {
  buildLayerTree,
  humanize,
  layerBranchIds,
  layerName,
  layerPath,
  visibleLayerRows,
} from "@/composables/canvas/layer-tree";
import { layerTreeKey } from "@/composables/canvas/layer-keyboard";

// A cut-down eCommerce Section: a wrapping header with a "See more" button
// whose link and icon are folded into it, and a column of product details.
const json = [
  { id: "ec_background", parent: null, textContent: null },
  { id: "ec_header", parent: null, textContent: null },
  { id: "ec_headerTitle", parent: null, textContent: "New Arrivals." },
  { id: "ec_seeMoreButton", parent: null, textContent: null },
  {
    id: "ec_seeMoreButtonLink",
    parent: "ec_seeMoreButton",
    textContent: "See more",
  },
  { id: "ec_seeMoreButtonIcon", parent: "ec_seeMoreButton", textContent: null },
  { id: "ec_product", parent: null, textContent: null },
  {
    id: "ec_productImageContainer",
    parent: "ec_productImage",
    textContent: null,
  },
  { id: "ec_productImage", parent: null, textContent: null },
  {
    id: "ec_productDetails",
    parent: null,
    textContent: null,
    visibility: "none",
  },
  {
    id: "ec_productTitle",
    parent: null,
    textContent: "Abstract<br>Sweatshirt",
  },
];

const html = `
<div id="ec_background" style="display:flex;flex-direction:column">
  <div id="ec_header" style="display: flex; flex-wrap: wrap">
    <div id="ec_headerTitle">New Arrivals.</div>
    <div id="ec_seeMoreButton" style="display:flex">
      <a id="ec_seeMoreButtonLink">See more</a>
      <img id="ec_seeMoreButtonIcon">
    </div>
  </div>
  <div id="ec_product" style="display:flex;flex-direction:column">
    <div id="ec_productImageContainer"><img id="ec_productImage"></div>
    <div id="ec_productDetails" style="display:none">
      <div id="ec_productTitle">Abstract<br>Sweatshirt</div>
    </div>
  </div>
</div>`;

const tree = buildLayerTree({ json, html });

const outline = (nodes = tree, depth = 0): string[] =>
  nodes.flatMap((n) => [
    `${"  ".repeat(depth)}${n.name} <${n.kind}>${
      n.holds ? ` [${n.holds}]` : ""
    }${n.hidden ? " hidden" : ""}`,
    ...outline(n.children, depth + 1),
  ]);

describe("Layers tree", () => {
  it("nests rows as the canvas does, folding grouped elements into their parent", () => {
    expect(outline()).toEqual([
      "Header <wrap>",
      "  New Arrivals. <text>",
      "  See more button <button> [text + icon]",
      "Product <column>",
      "  Image <image>",
      "  Details <container> hidden",
      "    Abstract Sweatshirt <text>",
    ]);
  });

  it("keeps json indexes so a row selects the right element", () => {
    const image = tree[1].children[0];
    expect(json[image.jsonIndex].id).toBe("ec_productImage");
  });

  it("names rows readably", () => {
    expect(humanize("seeMoreButton")).toBe("See more button");
    expect(humanize("item1")).toBe("Item 1");
    expect(humanize("actionGroup")).toBe("Action group");
    expect(
      layerName({ id: "f2_item1Image", textContent: null }, "f2_item1")
    ).toBe("Image");
    expect(layerName({ id: "f2_items", textContent: null }, "f2_item1")).toBe(
      "Items"
    );
    // Copy is shown as written, never recased.
    expect(layerName({ id: "x_t", textContent: "Overalls and Covers" })).toBe(
      "Overalls and Covers"
    );
  });

  it("returns no rows without markup", () => {
    expect(buildLayerTree({ json, html: "" })).toEqual([]);
  });

  it("shows children only of open rows, one level deeper each", () => {
    expect(visibleLayerRows(tree, new Set()).map((r) => r.node.name)).toEqual([
      "Header",
      "Product",
    ]);
    const open = visibleLayerRows(
      tree,
      new Set(["ec_product", "ec_productDetails"])
    );
    expect(open.map((r) => `${r.depth} ${r.node.name}`)).toEqual([
      "1 Header",
      "1 Product",
      "2 Image",
      "2 Details",
      "3 Abstract Sweatshirt",
    ]);
  });

  it("finds the path to a row, and every branch for expand-all", () => {
    expect(layerPath(tree, "ec_productTitle")).toEqual([
      "ec_product",
      "ec_productDetails",
      "ec_productTitle",
    ]);
    expect(layerPath(tree, "nope")).toEqual([]);
    expect(layerBranchIds(tree)).toEqual([
      "ec_header",
      "ec_product",
      "ec_productDetails",
    ]);
  });
});

describe("Layers keyboard", () => {
  // Rows as the panel renders them: level, open state, caret.
  const panel = () => {
    globalThis.document.body.innerHTML = `
      <div role="tree">
        <div role="treeitem" aria-level="1" aria-expanded="true" tabindex="0" id="a"><button class="layer__row__caret"></button></div>
        <div role="treeitem" aria-level="2" aria-expanded="false" tabindex="-1" id="b"><button class="layer__row__caret"></button></div>
        <div role="treeitem" aria-level="2" tabindex="-1" id="c"></div>
      </div>`;
    const tree = globalThis.document.querySelector(
      '[role="tree"]'
    ) as HTMLElement;
    const row = (id: string) =>
      globalThis.document.getElementById(id) as HTMLElement;
    Element.prototype.scrollIntoView = jest.fn();
    return { tree, row };
  };
  const send = (key: string, on: HTMLElement, tree: HTMLElement) => {
    const e = new KeyboardEvent("keydown", { key, bubbles: true });
    Object.defineProperty(e, "target", { value: on });
    return layerTreeKey(e, tree);
  };

  it("moves with the arrows and goes to the parent on ← from a closed row", () => {
    const { tree, row } = panel();
    expect(send("ArrowDown", row("a"), tree)).toBe(true);
    expect(globalThis.document.activeElement).toBe(row("b"));
    send("ArrowDown", row("b"), tree);
    expect(globalThis.document.activeElement).toBe(row("c"));
    send("ArrowLeft", row("c"), tree);
    expect(globalThis.document.activeElement).toBe(row("a"));
  });

  it("opens a closed row with →, closes an open one with ←, selects with Enter", () => {
    const { tree, row } = panel();
    const caretB = jest.fn();
    const caretA = jest.fn();
    const select = jest.fn();
    row("b").querySelector("button")?.addEventListener("click", caretB);
    row("a").querySelector("button")?.addEventListener("click", caretA);
    row("c").addEventListener("click", select);
    send("ArrowRight", row("b"), tree);
    send("ArrowLeft", row("a"), tree);
    send("Enter", row("c"), tree);
    expect(caretB).toHaveBeenCalledTimes(1);
    expect(caretA).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("selects the parent on Escape and ignores other keys", () => {
    const { tree, row } = panel();
    const parent = jest.fn();
    row("a").addEventListener("click", parent);
    expect(send("Escape", row("c"), tree)).toBe(true);
    expect(parent).toHaveBeenCalledTimes(1);
    expect(send("x", row("c"), tree)).toBe(false);
    expect(send("Escape", row("a"), tree)).toBe(false);
  });
});
