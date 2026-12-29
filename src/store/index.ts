import { createStore } from "vuex";
import auth from "@/store/modules/auth";
import projects from "@/store/modules/projects";
import components from "@/store/modules/components";
import canvas from "@/store/modules/canvas";
import folders from "@/store/modules/folders";
import connectors from "@/store/modules/connectors";
import modals from "@/store/modules/modals";
import preview from "@/store/modules/preview";
import panel from "@/store/modules/panel";
import layers from "@/store/modules/layers";
import toast from "@/store/modules/toast";
import history from "@/store/modules/history";
import element from "@/store/modules/element";
import workspace from "@/store/modules/workspace";
import assistant from "@/store/modules/assistant";
import templates from "@/store/modules/templates";
import createPersistedState from "vuex-persistedstate";

export default createStore({
  state: {
    data: "new",
  },
  getters: {},
  mutations: {},
  actions: {},
  modules: {
    auth,
    projects,
    folders,
    components,
    canvas,
    connectors,
    modals,
    preview,
    panel,
    layers,
    toast,
    history,
    element,
    workspace,
    assistant,
    templates,
  },
  plugins: [
    createPersistedState({
      paths: [
        "auth",
        "components",
        "canvas",
        "connectors",
        "modals",
        "preview",
        "panel",
        "layers",
        "toast",
        "history",
        "element",
        // Only the last tab used: Templates themselves load with the Canvas.
        "templates.tab",
      ],
      storage: {
        getItem: (key) => localStorage.getItem(key),
        setItem: (key, state) => localStorage.setItem(key, state),
        removeItem: (key) => localStorage.removeItem(key),
      },
    }),
  ],
});
