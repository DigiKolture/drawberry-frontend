import store from "@/store";
import router from "@/router";
import type { Template } from "@/store/modules/templates";

/**
 * Once a project's Canvas has loaded: if it was just started from a Template, put the
 * Template's Sections and styles in. It's the project's starting point, not an edit, so
 * there's nothing to undo.
 */
export const applyPendingTemplate = (
  projectId: string,
  addTemplate: (template: Template, positionIndex: number) => void
): boolean => {
  const pending = store.getters["templates/pendingTemplate"];
  if (!pending) return false;
  store.commit("templates/SET_PENDING_TEMPLATE", null);
  if (
    pending.projectId !== projectId ||
    store.getters["canvas/workspaceComponents"].length > 0
  )
    return false;
  addTemplate(pending.template, 0);
  store.commit("history/RESET_HISTORY_STACK", {});
  return true;
};

/**
 * Starting a project from All Projects: blank, or from a Template. A Template's Sections
 * go in once the new project's Canvas has loaded (see Canvas.vue), so a project made from
 * a Template is an ordinary project.
 */
export function useStartProject() {
  const create = async (template: Template | null) => {
    const data = await store.dispatch("projects/storeProject", {
      name: template ? template.name : "Untitled project",
    });
    store.commit("projects/SET_PROJECT", data.project);
    store.commit(
      "templates/SET_PENDING_TEMPLATE",
      template ? { projectId: data.project.id, template } : null
    );
    await router.push({ name: "Canvas", params: { id: data.project.id } });
  };

  return {
    startBlank: () => create(null),
    startFromTemplate: (template: Template) => create(template),
  };
}
