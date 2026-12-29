import { computed } from "vue";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { focus } from "@/composables/canvas/focus";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { CanvasBreakpoints } from "@/store/modules/canvas/types";
import ObjectId from "bson-objectid";
import { project } from "@/composables/project/project";
import { useRoute } from "vue-router";
import { helpers } from "@/composables/helpers";
import { canvas } from "@/composables/canvas/canvas";
const { copyObject } = helpers();
const { updateComponentBorder } = canvas();

export function modifiersProjectActions() {
  const { updateHistory } = history();
  const { removeFocus } = focus();
  const { createProjectComponentObj, duplicateProjectComponentObj } = project();
  const route = useRoute();

  const style = computed(() => {
    return store.getters["canvas/style"];
  });

  const workspaceComponents = computed(() => {
    return store.getters["canvas/workspaceComponents"];
  });

  /**
   * @param componentItem - the Component item the new Section is linked to
   * @param positionIndex
   * @param options.content - the Section's own html and json, e.g. a Template Section's;
   *   the Component item's are still its defaults, so a later Library upgrade keeps them.
   *   Its fonts, corners and shadow are kept as they are: they're part of its design, so
   *   the project's font and layout don't apply to it.
   * @param options.group - a history group, so several adds undo as one step
   * @param options.save - false to leave saving to the caller, after several adds
   */
  const addProjectComponent = (
    componentItem: any,
    positionIndex: number,
    options: {
      content?: { html: string; json: any[] };
      group?: string;
      save?: boolean;
    } = {}
  ) => {
    const projectId = route.params.id as string;

    const projectComponentId = new ObjectId().toHexString();
    const componentItemCopy = copyObject(componentItem);
    const content = options.content
      ? JSON.parse(JSON.stringify(options.content))
      : componentItemCopy;

    const { html, json } = options.content
      ? content
      : updateComponentBorder(style.value.layout, content.json, content.html);

    const projectComponent = createProjectComponentObj(
      projectComponentId,
      projectId,
      componentItemCopy,
      json,
      html
    );

    store.commit("canvas/SET_HAS_WORKSPACE_COMPONENTS", true);

    updateHistory({
      type: HistoryActionTypes.PROJECT_COMPONENT_ADD,
      projectComponent,
      positionIndex: positionIndex,
      workspaceComponentItemId: projectComponentId,
      group: options.group,
    });

    workspaceComponents.value.splice(positionIndex, 0, projectComponent);
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", workspaceComponents.value);

    // Apply the project's font FAMILY to the new component — and only the family. This used
    // to also force `font-weight: 400`, which flattened every catalog title (800/700/500)
    // to regular on the current breakpoint the moment a component was added, so titles
    // rendered non-bold on the Canvas (and, faithfully, in the compiled email). Weights are
    // the component's design; the font loader resolves them per family, and a browser
    // synthesises bold for a variant the family lacks. (Changing the project font from the
    // sidebar still resets weights on purpose — see SidebarFontStyle.)
    // Every breakpoint: the project font is project-wide, and writing only the one being
    // viewed left a component added on Mobile carrying the catalog font on Desktop.
    if (!options.content)
      store.commit("canvas/UPDATE_PROJECT_COMPONENTS_STYLE", {
        projectIndex: positionIndex,
        style: {
          "font-family": style.value.fontFamily,
        },
        breakpoints: Object.values(CanvasBreakpoints),
      });

    if (options.save !== false)
      store.dispatch("canvas/updateProjectComponentsAndStyles").then();
  };

  /**
   * @param itemIndex - Component Index to duplicate
   * @param positionIndex - Position to place the duplicated component
   */
  const duplicateProjectComponent = (
    itemIndex: number,
    positionIndex: number
  ) => {
    const projectComponentItem = workspaceComponents.value[itemIndex];

    const newProjectComponentId = new ObjectId().toHexString();
    const projectId = route.params.id as string;

    const projectComponentCleaned = JSON.parse(
      JSON.stringify(projectComponentItem)
    );

    const projectComponent = duplicateProjectComponentObj(
      newProjectComponentId,
      projectId,
      projectComponentCleaned
    );

    updateHistory({
      type: HistoryActionTypes.PROJECT_COMPONENT_DUPLICATE,
      projectComponent,
      positionIndex,
      workspaceComponentItemId: newProjectComponentId,
    });

    workspaceComponents.value.splice(positionIndex, 0, projectComponent);
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", workspaceComponents.value);

    //TODO: Might remove this temp since we are calling API every 5 secs
    // store.dispatch("canvas/updateProjectComponentsAndStyles");
  };

  /** @param group - a history group, so several changes undo as one step */
  const deleteProjectComponent = (positionIndex: number, group?: string) => {
    const projectComponent = workspaceComponents.value[positionIndex];

    store.commit("canvas/SET_CURRENT_HOVER_ELEMENT", {
      id: null,
      componentIndex: null,
    });

    updateHistory({
      type: HistoryActionTypes.PROJECT_COMPONENT_DELETE,
      projectComponent,
      positionIndex,
      workspaceComponentItemId: projectComponent.id,
      group,
    });

    workspaceComponents.value.splice(positionIndex, 1);
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", workspaceComponents.value);

    if (workspaceComponents.value.length == 0) {
      store.commit("canvas/SET_HAS_WORKSPACE_COMPONENTS", false);
    }

    //Delete project component from the backend
    store
      .dispatch("canvas/deleteProjectComponent", {
        projectComponentItemId: projectComponent.id,
      })
      .then();

    removeFocus();
  };

  return {
    addProjectComponent,
    duplicateProjectComponent,
    deleteProjectComponent,
  };
}
