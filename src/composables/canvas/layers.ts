import { computed } from "vue";
import store from "@/store";

export function layers() {
  const workspaceComponents = computed(() => {
    return store.getters["canvas/workspaceComponents"];
  });

  const getComponentElementIndexUsingId = (
    componentItem: any,
    elementId: string
  ) => {
    const jsonIndex = componentItem.json.findIndex(
      (el: any) => el.id == elementId
    );
    return jsonIndex;
  };

  const dragComponentItemLayer = (e: any, itemIndex: number) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.dropEffect = "move";
    e.dataTransfer.setData("fromLayerComponentItemIndex", itemIndex);
  };

  const addHoverClassToElement = (element: any) => {
    element.classes =
      element.classes &&
      element.classes.value &&
      typeof element.classes.value === "object"
        ? element.classes.value.push("hover")
        : ["hover"];

    return element;
  };

  const addClassToElement = (element: any, className = "hover") => {
    element.classes =
      element.classes &&
      element.classes.value &&
      typeof element.classes.value === "object"
        ? element.classes.value.push(className)
        : [className];

    return element;
  };

  const removeHoverClassFromElement = (element: any) => {
    element.classes =
      element.classes &&
      typeof element.classes === "object" &&
      element.classes.includes("hover")
        ? element.classes.filter((classs: string) => classs !== "hover")
        : element.classes;
    return element;
  };

  const removeClassFromElement = (element: any, className = "hover") => {
    element.classes =
      element.classes &&
      typeof element.classes === "object" &&
      element.classes.includes(className)
        ? element.classes.filter((classs: string) => classs !== className)
        : element.classes;
    return element;
  };

  const resetTabStates = () => {
    const indices: Record<string, boolean> = {};
    for (let i = 0; i < workspaceComponents.value.length; i++) {
      indices[i.toString()] = false;
    }
    return indices;
  };

  return {
    dragComponentItemLayer,
    getComponentElementIndexUsingId,
    addHoverClassToElement,
    removeClassFromElement,
    addClassToElement,
    removeHoverClassFromElement,
    resetTabStates,
  };
}
