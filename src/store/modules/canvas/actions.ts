import { ActionTree } from "vuex";
import {
  CanvasSaveStatus,
  CanvasState,
  ProjectStyle,
} from "@/store/modules/canvas/types";
import { RootState } from "@/store/types";
import AxiosClient from "@/services/api";
import router from "@/router";
import { canvas } from "@/composables/canvas/canvas";
import ObjectId from "bson-objectid";
import { helpers } from "@/composables/helpers";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { history } from "@/composables/canvas/history";
import { focus } from "@/composables/canvas/focus";
import { project } from "@/composables/project/project";
import { compile } from "@/composables/canvas/compile/compile";
import store from "@/store";
import { updateDom } from "@/composables/canvas/update_dom";
import { historiesForSave } from "@/store/modules/history/saved-history";

const { undoStack } = history();
const { updateComponentBorder, removeClasses } = canvas();
const {
  createProjectComponentObj,
  duplicateProjectComponentObj,
  formatProjectComponents,
} = project();
const { copyObject } = helpers();
const { updateHistory } = history();
const { scrollTo } = focus();

/** Sections as the project reads back, rendered like any loaded Section. */
const renderSections = (components: any[]) => {
  const { updateComponentItemDom } = updateDom();
  return formatProjectComponents(components).map((component) =>
    updateComponentItemDom(component)
  );
};

export const actions: ActionTree<CanvasState, RootState> = {
  getProjectComponentItems(
    { state, commit, getters, dispatch },
    projectId: string
  ): Promise<void> {
    dispatch("prepareCanvas");
    const sidebarNavContentVal = getters.sidebarNavContent;
    return AxiosClient.get(`/projects/${projectId}`)
      .then((res: any) => {
        const data = res.data;
        commit("projects/SET_PROJECT", data.data.project, { root: true });
        const fromPreview = state.navigatedFromPreview;
        if (!fromPreview) {
          commit("history/RESET_HISTORY_STACK", {}, { root: true });
        }
        commit("SET_WORKSPACE_COMPONENTS", {
          components: formatProjectComponents(data.data.project.components),
          saveStatus: CanvasSaveStatus.SAVED,
        });
        const style = data.data.project.style;
        commit("SET_STYLE", {
          style: { ...style },
          saveStatus: CanvasSaveStatus.SAVED,
        });
        commit("SET_GENERAL_STYLE", { ...style });

        const hasWorkspaceComponent =
          data.data.project.components &&
          data.data.project.components.length > 0;

        commit("SET_HAS_WORKSPACE_COMPONENTS", hasWorkspaceComponent);
        if (hasWorkspaceComponent) {
          commit("SET_SIDEBAR_NAVBAR_CONTENT", sidebarNavContentVal);
        }

        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  getGoogleFonts({ commit }): Promise<void> {
    return AxiosClient.get("/relays/google/fonts")
      .then((res: any) => {
        const data = res.data;
        commit("SET_GOOGLE_FONTS", data.data.fonts);
        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  updateProjectComponent(
    _,
    { projectId, projectComponentItemId, data }
  ): Promise<void> {
    return AxiosClient.put(
      `/projects/${projectId}/components/${projectComponentItemId}`,
      data
    )
      .then((res: any) => {
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  // Compile-and-store the current Canvas before it is served — the single home for the
  // ADR-0005 "recompile before export/download/preview" precondition. It runs
  // unconditionally (not just when there are unsaved edits) because an existing project may
  // simply never have been compiled yet — without this its stored Compiled email HTML is
  // absent and export/download/preview would fail with "not compiled". Reachable only from
  // the Canvas page, where the mounted Canvas can be measured.
  async recompileAndStore({ dispatch }): Promise<void> {
    await dispatch("updateProjectComponentsAndStyles");
  },
  async updateProjectComponentsAndStyles({ state, commit }): Promise<void> {
    // if (!hasProjectChanged()) {
    //   return;
    // }
    // A Revert preview shows an old design that isn't the project's: never save it
    // (Export, Preview and the like recompile-and-store through here).
    if (store.getters["assistant/preview"]) {
      throw new Error("Finish the Revert preview first: Cancel it, or Revert.");
    }
    const currentRoute: any = router.currentRoute;
    const projectId = currentRoute._value.params.id;

    const projectComponents = state.workspaceComponents.map(
      (workspaceComponent) => {
        return {
          projectComponentItemId: workspaceComponent.id,
          json: removeClasses(workspaceComponent.json),
          componentItemId: workspaceComponent.componentItem,
          defaultJson: workspaceComponent.defaultJson,
          html: workspaceComponent.defaultHtml,
          defaultHtml: workspaceComponent.defaultHtml,
          componentItemHistoryId: workspaceComponent.componentItemHistory,
          version: workspaceComponent.version,
          // A Section the Assistant wrote has no Component item: it keeps its own name.
          ...(workspaceComponent.componentItem
            ? {}
            : { name: workspaceComponent.componentItemName }),
        };
      }
    );
    const style: ProjectStyle = state.style;

    // Compile the rendered Canvas here — the frontend is the sole producer of the
    // Compiled email HTML (ADR-0005). The Source hash fingerprints exactly the json being
    // uploaded, so the backend can tell whether its stored HTML is current. If the Canvas
    // isn't mounted to measure, compileCanvas returns null and we upload without a
    // compiled artifact, which the backend reads as "needs recompile".
    const { compileCanvas } = compile();
    const compiled = await compileCanvas(
      projectComponents.map((component) => component.json),
      style
    );

    return AxiosClient.put(`/projects/${projectId}/components/styles`, {
      projectComponents,
      style,
      histories: historiesForSave(undoStack.value),
      ...(compiled
        ? {
            compiledHtml: compiled.compiledHtml,
            sourceHash: compiled.sourceHash,
          }
        : {}),
    })
      .then((res: any) => {
        commit("SET_SAVE_STATUS", CanvasSaveStatus.SAVED);
        commit("SET_UPDATED_COMPONENTS", []); // TODO: Check if this is still relevant
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  async duplicateProjectComponent(
    { state, commit, dispatch },
    { projectComponentItem, positionIndex }
  ): Promise<void> {
    const currentRoute: any = router.currentRoute;
    const projectId = currentRoute._value.params.id;
    const newProjectComponentId = new ObjectId().toHexString();

    const projectComponentCleaned = JSON.parse(
      JSON.stringify(projectComponentItem)
    );

    // TODO: Might remove removeClasses since I am now checking if the current index is selected or hovered on before showing the border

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

    state.workspaceComponents.splice(positionIndex, 0, projectComponent);
    commit("SET_WORKSPACE_COMPONENTS", state.workspaceComponents);

    //TODO: Might remove this temp since we are calling API every 5 secs
    dispatch("updateProjectComponentsAndStyles");
  },
  deleteProjectComponent(_, { projectComponentItemId }): Promise<void> {
    const currentRoute: any = router.currentRoute;
    const projectId = currentRoute._value.params.id;

    return AxiosClient.delete(
      `/projects/${projectId}/components/${projectComponentItemId}`
    )
      .then((res: any) => {
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  updateFocusedElement({ state, commit }, element) {
    if (state.focusedIndex === null || state.focusedElement === null) return;

    //Update DOM before the API (Just to prevent waiting for changes)
    commit("UPDATE_FOCUSED_JSON_AND_DOM", element);
    // Not sure why this was added, removing for now because it is causing multiple scrolls
    setTimeout(() => {
      if (state.focusedIndex !== null) {
        // scrollTo(state.focusedIndex, element.id);
      }
    }, 0);
    // const projectComponentItem = state.workspaceComponents[state.focusedIndex];
    // pushComponentsElementsUpdates(element, projectComponentItem);
  },

  async updateProjectStyle({ commit }, style): Promise<void> {
    commit("SET_STYLE", style);
  },
  async updateFirstProjectComponentsStyles(
    { commit },
    { projectId, style }
  ): Promise<void> {
    commit("UPDATE_FIRST_PROJECT_COMPONENTS_STYLE", style);
    return AxiosClient.put(`/projects/${projectId}/components/first/styles`, {
      style,
    })
      .then((res: any) => {
        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  uploadImageToCloudinary(_, data): Promise<void> {
    return AxiosClient.post(`/utils/upload/image`, data, { timeout: 30000 })
      .then((res: any) => {
        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  async setSidebarNavbarContent({ commit }, content): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        commit("SET_SIDEBAR_NAVBAR_CONTENT", content);
        resolve();
      });
    });
  },

  /**
   * Re-read Sections from the backend after the Assistant changed them (all of them
   * when no ids are given), keeping everything else on the Canvas as it is.
   */
  async reloadSections(
    { state, commit, dispatch },
    sectionIds: string[] | null
  ): Promise<void> {
    const currentRoute: any = router.currentRoute;
    const projectId = currentRoute._value.params.id;
    const res: any = await AxiosClient.get(`/projects/${projectId}`);
    const project = res.data.data.project;
    const fresh = renderSections(project.components);
    const components = sectionIds
      ? state.workspaceComponents.map((component) =>
          sectionIds.includes(component.id)
            ? fresh.find((f) => f.id === component.id) ?? component
            : component
        )
      : fresh;
    commit("SET_WORKSPACE_COMPONENTS", {
      components,
      saveStatus: state.saveStatus,
    });
    commit("SET_HAS_WORKSPACE_COMPONENTS", components.length > 0);
    if (!sectionIds) {
      // The whole design: an Assistant Turn may have changed its style and Subject line.
      dispatch("applyAssistantProject", {
        style: project.style,
        subjectLine: project.subjectLine ?? "",
      });
    }
  },

  /**
   * Land an Assistant change to Sections as it streams in: the Sections it added or
   * changed (as the project reads back), in their new order (a removed one is left out).
   * The backend already saved them, so the save status stays.
   */
  applyAssistantSections(
    { state, commit },
    { sections = [], order }: { sections?: any[]; order?: string[] }
  ): void {
    const fresh = renderSections(JSON.parse(JSON.stringify(sections)));
    let components = state.workspaceComponents.map(
      (component) => fresh.find((f) => f.id === component.id) ?? component
    );
    for (const section of fresh) {
      if (!components.some((component) => component.id === section.id)) {
        components.push(section);
      }
    }
    if (order) {
      components = order
        .map((id) => components.find((component) => component.id === id))
        .filter(Boolean);
    }
    commit("SET_WORKSPACE_COMPONENTS", {
      components,
      saveStatus: state.saveStatus,
    });
    commit("SET_HAS_WORKSPACE_COMPONENTS", components.length > 0);
  },

  /** Land an Assistant change to the email as a whole: its style or Subject line. */
  applyAssistantProject(
    { state, commit },
    { style, subjectLine }: { style?: ProjectStyle; subjectLine?: string }
  ): void {
    if (style) {
      // Over what's there: a part the stored style lacks keeps the Canvas's value.
      const merged = { ...state.style, ...style };
      commit("SET_STYLE", { style: merged, saveStatus: state.saveStatus });
      commit("SET_GENERAL_STYLE", { ...merged });
    }
    if (subjectLine !== undefined) {
      commit("projects/SET_SUBJECT_LINE", subjectLine, { root: true });
    }
  },

  /**
   * Show a whole design on the Canvas: Sections as the project reads back, the project
   * style and the Subject line. Revert uses it for its preview and once it has landed.
   */
  showDesign(
    { state, commit },
    {
      components,
      style,
      subjectLine,
      saveStatus = state.saveStatus,
    }: {
      components: any[];
      style: ProjectStyle;
      subjectLine: string;
      saveStatus?: CanvasSaveStatus;
    }
  ): void {
    const rendered = renderSections(components);
    commit("SET_WORKSPACE_COMPONENTS", { components: rendered, saveStatus });
    commit("SET_HAS_WORKSPACE_COMPONENTS", rendered.length > 0);
    commit("SET_STYLE", { style: { ...style }, saveStatus });
    commit("SET_GENERAL_STYLE", { ...style });
    commit("projects/SET_SUBJECT_LINE", subjectLine ?? "", { root: true });
  },

  prepareCanvas({ commit }): void {
    commit("SET_HAS_WORKSPACE_COMPONENTS", false);
    commit("SET_SIDEBAR_NAVBAR_CONTENT", null);
    commit("SET_DEFAULT_STYLE");
    commit("SET_UPDATED_COMPONENTS", []);
    commit("projects/SET_PROJECT", null, { root: true });
  },
};
