import store from "@/store";
import {
  canvasElement,
  layoutPreview,
} from "@/composables/canvas/panel/layout-preview";
import { layoutParentOf } from "@/composables/canvas/panel/child-sizing";
import { computed } from "vue";
import { scroll } from "@/composables/canvas/scroll";
import { CanvasEditableTypes } from "@/store/modules/canvas/types";
import { isLayoutContainer } from "@/composables/canvas/panel/flex-layout";
import { canHaveBorders } from "@/composables/canvas/panel/borders";
import { canHaveBackground } from "@/composables/canvas/panel/background-image";
import { groupControls } from "@/composables/canvas/panel/element-controls";

export function panel() {
  const { scrollTo } = scroll();

  interface TabStyles {
    title: string;
    index: number;
    styles: string[];
    attributes: string[];
    isContent?: boolean;
    /** Shown for any element that can take Borders, whatever its markup stores. */
    hasBorders?: boolean;
    /** Shown for any container, which can take a background image and colour (21). */
    hasBackground?: boolean;
    hasVisibility?: boolean;
    hasFlexLayout?: boolean;
    /** Shown from the element controls standard (22), not from what's stored. */
    standard?: "spacing" | "typography";
  }

  const tabsStyles: Record<string, TabStyles> = {
    layout: {
      title: "Layout",
      index: 0,
      styles: [],
      // attributes: ["align", "valign"],
      attributes: [],
      hasVisibility: true,
      hasFlexLayout: true,
    },
    spacing: {
      title: "Spacing",
      index: 1,
      styles: ["padding", "margin-top", "margin-bottom"],
      attributes: [],
      standard: "spacing",
    },
    typography: {
      title: "Typography",
      index: 2,
      styles: [
        "color",
        "font-size",
        "font-weight",
        "line-height",
        "letter-spacing",
        "text-align",
        "font-family",
      ],
      attributes: [],
      isContent: true,
      standard: "typography",
    },
    background: {
      title: "Background",
      index: 3,
      styles: ["background-color", "background-image"],
      attributes: ["background"],
      hasBackground: true,
    },
    borders: {
      title: "Borders",
      index: 4,
      styles: [
        "border-radius",
        "border",
        "border-top",
        "border-right",
        "border-bottom",
        "border-left",
      ],
      attributes: [],
      hasBorders: true,
    },
    effects: {
      title: "Effects",
      index: 5,
      styles: ["box-shadow"],
      attributes: [],
    },
    link: {
      title: "Link",
      index: 6,
      styles: [],
      attributes: ["href"],
    },
    media: {
      title: "Media",
      index: 7,
      styles: [],
      attributes: ["src"],
    },
  };

  const focusedElement = computed(() => {
    return store.getters["canvas/focusedElement"];
  });

  const focusedChildrenElements = computed(() => {
    return store.getters["canvas/focusedChildrenElements"];
  });

  /** The focused element, or one of its children, can take Borders. */
  const showsBorders = computed(
    () =>
      canHaveBorders(focusedElement.value) ||
      (focusedChildrenElements.value ?? []).some(canHaveBorders)
  );

  /** Which Spacing and Typography controls the lead and each member get (backlog 22). */
  const controls = computed(() =>
    groupControls(
      focusedElement.value,
      focusedChildrenElements.value ?? [],
      isFocusedTheFirstElement.value
    )
  );
  const anyControl = (
    has: (c: ReturnType<typeof groupControls>["lead"]) => boolean
  ) => has(controls.value.lead) || controls.value.members.some(has);

  const focusedIndex = computed(() => {
    return store.getters["canvas/focusedIndex"];
  });

  const hasFocused = computed(() => {
    return focusedElement.value !== null && focusedIndex.value !== null;
  });

  const workspaceComponents = computed(() => {
    return store.getters["canvas/workspaceComponents"];
  });

  const styles = computed(() => {
    return Object.keys(focusedElement.value?.attributes?.style?.value || []);
  });

  //This is duplicated in focus.ts
  const isFocusedTheFirstElement = computed(() => {
    if (!hasFocused.value) return false;
    const componentItem = workspaceComponents.value[focusedIndex.value];
    const firstElement = componentItem.json[0];
    return focusedElement.value.id === firstElement.id;
  });

  const isFocusedLayoutContainer = computed(() =>
    isLayoutContainer(focusedElement.value, store.getters["canvas/breakpoint"])
  );

  // A child of a Layout container gets the Width group. Read off the Canvas, because its
  // flex parent can be a non-editable wrapper. Images keep their size controls in Media.
  const isFocusedLayoutChild = computed(() => {
    void layoutPreview.tick;
    const index = store.getters["canvas/focusedIndex"];
    if (index === null || index === undefined || !focusedElement.value)
      return false;
    const el = canvasElement(index, focusedElement.value.id);
    return !!el && el.tagName !== "IMG" && !!layoutParentOf(el);
  });

  const parentStyles = computed(() => {
    let keys: string[] = [];
    for (const focusedChild of focusedChildrenElements.value) {
      keys = keys.concat(
        Object.keys(focusedChild.attributes?.style?.value || [])
      );
    }
    return keys;
  });

  const isParentStyle = (style: string) => {
    return !!(style && parentStyles.value.includes(style));
  };

  const attributes = computed(() => {
    return Object.keys(focusedElement.value?.attributes || {});
  });

  // const parentAttributes = computed(() => {
  //   return Object.keys(focusedParentElement.value?.attributes || {});
  // });

  const parentAttributes = computed(() => {
    let keys: string[] = [];
    for (const focusedChild of focusedChildrenElements.value) {
      keys = keys.concat(Object.keys(focusedChild.attributes));
    }
    return keys;
  });

  const isParentAttribute = (attribute: string) => {
    return !!(attribute && parentAttributes.value.includes(attribute));
  };

  const showStyle = (style: string) => {
    return style ? styles.value.includes(style) : true;
  };

  const childHasStyle = (index: number, style: string) => {
    const childStyles =
      focusedChildrenElements.value?.[index]?.attributes?.style?.value || {};
    return Object.keys(childStyles).includes(style);
  };

  const childHasAttribute = (index: number, attribute: string) => {
    const childAttributes =
      focusedChildrenElements.value?.[index]?.attributes || {};
    return Object.keys(childAttributes).includes(attribute);
  };

  const hasCurrentOrChildrenStyles = (style: string) => {
    return style
      ? styles.value.includes(style) || parentStyles.value.includes(style)
      : true;
  };

  // const showStyle = (style: string) => {
  //   return style ? styles.value.includes(style) : true;
  // };

  const hasCurrentOrChildrenAttributes = (attribute: string) => {
    return attribute
      ? attributes.value.includes(attribute) ||
          parentAttributes.value.includes(attribute)
      : true;
  };

  const hasAttributes = (attribute: string) => {
    return attributes.value.includes(attribute);
  };

  const hasParentContents = (modifier: string) => {
    if (focusedChildrenElements.value.length === 0) return false;
    for (const focusedChild of focusedChildrenElements.value) {
      if (
        focusedChild[modifier] == null ||
        focusedChild[modifier] == undefined
      ) {
        return false;
      }
    }
    return true;
  };

  const hasContent = (modifier: string) => {
    if (!focusedElement.value) return false;
    if (
      focusedElement.value[modifier] === null ||
      focusedElement.value[modifier] === undefined
    ) {
      return false;
    }
    return true;
  };

  const hasChildOrParentContent = (modifier: string) => {
    return hasContent(modifier) || hasParentContents(modifier);
  };

  const childHasContent = (index: number, modifier: string) => {
    const childContent = focusedChildrenElements.value?.[index];
    if (!childContent) return false;
    //Allow empty string because of text
    if (
      childContent[modifier] === null ||
      childContent[modifier] === undefined
    ) {
      return false;
    }
    return true;
  };

  const anyChildHasContent = (modifier: string) => {
    return focusedChildrenElements.value?.some(
      (child: any) =>
        child && child[modifier] !== null && child[modifier] !== undefined
    );
  };

  const anyChildHasStyle = (style: string) => {
    return focusedChildrenElements.value?.some((child: any) =>
      Object.keys(child?.attributes?.style?.value || {}).includes(style)
    );
  };

  const anyChildHasAttribute = (attribute: string) => {
    return focusedChildrenElements.value?.some((child: any) =>
      Object.keys(child?.attributes || {}).includes(attribute)
    );
  };

  // The focused element's own content should only be editable when it has no
  // text-bearing children. Otherwise its textContent is just the aggregate of
  // its children, and editing it (el.html) would wipe out those children while
  // also showing a duplicate Content box alongside the child's own.
  const hasOwnContent = (modifier: string) => {
    return hasContent(modifier) && !anyChildHasContent(modifier);
  };

  // Same idea as hasOwnContent for styles/attributes: a wrapper element (e.g. a
  // div wrapping an anchor) shares the same style/attribute as its child, so the
  // parent control is a duplicate of the child's. Only show the parent's own
  // control when no child already carries that style/attribute.
  const showOwnStyle = (style: string) => {
    return showStyle(style) && !anyChildHasStyle(style);
  };

  const hasOwnAttribute = (attribute: string) => {
    return hasAttributes(attribute) && !anyChildHasAttribute(attribute);
  };

  const showTab = (tab: TabStyles) => {
    if (tab.standard === "spacing") return anyControl((c) => !!c.spacing);
    if (tab.standard === "typography")
      return (
        anyControl((c) => c.typography || c.align) ||
        hasChildOrParentContent("textContent")
      );
    for (const style of tab.styles) {
      const hasStyle = hasCurrentOrChildrenStyles(style);
      if (hasStyle) return true;
    }
    for (const attr of tab.attributes) {
      const hasAttr = hasCurrentOrChildrenAttributes(attr);
      if (hasAttr) return true;
    }

    return (
      (tab.hasBorders && showsBorders.value) ||
      (tab.hasBackground &&
        (canHaveBackground(focusedElement.value) ||
          (focusedChildrenElements.value ?? []).some(canHaveBackground))) ||
      (tab.hasFlexLayout &&
        (isFocusedLayoutContainer.value || isFocusedLayoutChild.value)) ||
      (tab.isContent && hasChildOrParentContent("textContent")) ||
      // Same rule as the Layout group's Display control, so the group never opens empty.
      // Display shows only for the element itself, and never for a component's first element.
      (tab.hasVisibility &&
        hasContent("visibility") &&
        !isFocusedTheFirstElement.value)
    );
  };

  const resetTabStates = () => {
    const indices: Record<string, boolean> = {};
    for (const key in tabsStyles) {
      const tab = tabsStyles[key];
      if (showTab(tab)) {
        indices[tab.index.toString()] = false;
      }
    }
    return indices;
  };

  const getIndexOfTab = (
    type: CanvasEditableTypes,
    name = ""
  ): number | null => {
    for (const key in tabsStyles) {
      const tab = tabsStyles[key];

      if (
        type === CanvasEditableTypes.STYLE &&
        name &&
        tab.styles.includes(name)
      ) {
        return tab.index;
      }

      if (
        type === CanvasEditableTypes.ATTRIBUTE &&
        name &&
        tab.attributes.includes(name)
      ) {
        return tab.index;
      }

      if (type === CanvasEditableTypes.CONTENT && tab.isContent) {
        return tab.index;
      }

      if (type === CanvasEditableTypes.CONTENT && tab.hasVisibility) {
        return tab.index;
      }
    }
    return null; // Return null if not found
  };
  const openModifierTab = (type: CanvasEditableTypes, modifier = "") => {
    const index = getIndexOfTab(type, modifier);
    if (index === null) return;
    store.commit("panel/SET_ACTIVE_TAB_STATE", index.toString());
    console.log("<<<<<<<<< openModifierTab >>>>>>>>>>");

    setTimeout(() => {
      console.log("<<<<<<<<< >>>>>>>>>>");
      // modifier =
      //   modifier === "textContent" ? CanvasEditableTypes.CONTENT : modifier;
      scrollTo(`#panel-tab-${index} #${modifier ? modifier : type}`); //If modifier is empty use type, this will work for content scenario
    }, 0);
  };

  return {
    controls,
    showTab,
    isFocusedLayoutContainer,
    isFocusedLayoutChild,
    isParentAttribute,
    isParentStyle,
    hasCurrentOrChildrenStyles,
    childHasStyle,
    childHasAttribute,
    showStyle,
    showOwnStyle,
    hasAttributes,
    hasOwnAttribute,
    hasContent,
    hasOwnContent,
    childHasContent,
    tabsStyles,
    canHaveBorders,
    getIndexOfTab,
    resetTabStates,
    openModifierTab,
  };
}
