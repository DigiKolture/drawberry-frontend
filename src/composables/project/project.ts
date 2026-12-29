import { canvas } from "@/composables/canvas/canvas";
import { tidyJson } from "@/composables/canvas/elements/view-styles";

export function project() {
  const { removeClasses } = canvas();

  const createProjectComponentObj = (
    projectComponentId: string,
    projectId: string,
    componentItem: any,
    json: any[],
    html: string
  ) => {
    return {
      _id: projectComponentId,
      id: projectComponentId,
      project: projectId,
      componentItem: componentItem.id,
      componentItemName: componentItem.name,
      // Mobile values equal to desktop's follow desktop (backlog 13).
      json: tidyJson(json),
      html,
      // Its own copy: the add path passes this same array as json, and edits to the
      // Section would otherwise edit the library version it was made from.
      defaultJson: JSON.parse(JSON.stringify(componentItem.json)),
      defaultHtml: componentItem.html,
      version: componentItem.version,
      componentItemHistory: componentItem.componentItemHistory,
    };
  };

  const duplicateProjectComponentObj = (
    newProjectComponentId: string,
    projectId: string,
    projectComponentCleaned: any
  ) => {
    // TODO: Might remove removeClasses since I am now checking if the current index is selected or hovered on before showing the border
    return {
      _id: newProjectComponentId,
      id: newProjectComponentId,
      project: projectId,
      componentItem: projectComponentCleaned.componentItem,
      json: removeClasses(projectComponentCleaned.json),
      html: projectComponentCleaned.html,
      componentItemName: projectComponentCleaned.componentItemName,
      defaultHtml: projectComponentCleaned.defaultHtml,
      defaultJson: projectComponentCleaned.defaultJson,
      version: projectComponentCleaned.version,
      componentItemHistory: projectComponentCleaned.componentItemHistory,
    };
  };

  const formatProjectComponents = (projectComponents: any[]) => {
    return projectComponents.map((projectComponent) => {
      // A Section the Assistant wrote has no Component item: it carries its own name.
      const componentItem = projectComponent.componentItem;
      return {
        _id: projectComponent.id,
        id: projectComponent.id,
        project: projectComponent.project,
        componentItem: componentItem?.id ?? null,
        componentItemName:
          componentItem?.name ?? projectComponent.name ?? "Section",
        // Saved before mobile followed desktop: mobile values equal to desktop's are
        // dropped so they follow it now. Nothing looks different (backlog 13).
        json: tidyJson(projectComponent.json),
        html: projectComponent.html,
        // The library version the Section was made from. Not the Section itself: saves
        // send this back, and upgrades measure the user's edits against it.
        defaultJson: projectComponent.defaultJson ?? projectComponent.json,
        defaultHtml: projectComponent.defaultHtml ?? projectComponent.html,
        version: projectComponent.version,
        componentItemHistory: projectComponent.componentItemHistory,
      };
    });
  };

  return {
    createProjectComponentObj,
    duplicateProjectComponentObj,
    formatProjectComponents,
  };
}
