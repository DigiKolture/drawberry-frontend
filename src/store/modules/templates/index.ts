import { Module } from "vuex";
import { RootState } from "@/store/types";
import AxiosClient from "@/services/api";

/** One Section of a Template: a Component item, with the Template's own content. */
export interface TemplateSection {
  /** The Component item's id. */
  componentItem: string;
  html: string;
  json: any[];
}

export interface Template {
  _id: string;
  name: string;
  slug: string;
  category: string;
  orderNum: number;
  /** One line shown in the Preview pop-up. */
  description?: string;
  sections: TemplateSection[];
  emailStyle?: {
    backgroundColor?: string;
    buttonColor?: string;
    previewText?: string;
  };
}

export interface TemplateCategory {
  category: string;
  templates: Template[];
}

/** The Components panel's two tabs. */
export type PanelTab = "components" | "templates";

/** The tab the panel shows: the last one used, or Components when there are no Templates. */
export const shownTab = (
  hasTemplates: boolean,
  lastTab: PanelTab | null
): PanelTab => (hasTemplates ? lastTab ?? "components" : "components");

/** The tab to open the panel on: Templates for an empty design, otherwise the shown tab. */
export const openingTab = (
  hasTemplates: boolean,
  sectionCount: number,
  lastTab: PanelTab | null
): PanelTab =>
  hasTemplates && sectionCount === 0
    ? "templates"
    : shownTab(hasTemplates, lastTab);

export interface TemplatesState {
  categories: TemplateCategory[];
  selectedCategory: string | null;
  draggedTemplate: Template | null;
  /** The Template shown in the Preview pop-up, if it's open. */
  previewTemplate: Template | null;
  /** A project just started from a Template, waiting for its Canvas to load. */
  pendingTemplate: { projectId: string; template: Template } | null;
  /** Whether the Template gallery on All Projects is open. */
  galleryOpen: boolean;
  /** The tab used last. Kept between visits. */
  tab: PanelTab | null;
}

const state: TemplatesState = {
  categories: [],
  selectedCategory: null,
  draggedTemplate: null,
  previewTemplate: null,
  pendingTemplate: null,
  galleryOpen: false,
  tab: null,
};

export const data: Module<TemplatesState, RootState> = {
  namespaced: true,
  state,
  getters: {
    categories: (s) => s.categories,
    selectedCategory: (s) => s.selectedCategory,
    selectedTemplates: (s) =>
      s.categories.find((c) => c.category === s.selectedCategory)?.templates ??
      [],
    draggedTemplate: (s) => s.draggedTemplate,
    previewTemplate: (s) => s.previewTemplate,
    pendingTemplate: (s) => s.pendingTemplate,
    galleryOpen: (s) => s.galleryOpen,
    templates: (s) => s.categories.flatMap((c) => c.templates),
    tab: (s) => s.tab,
  },
  mutations: {
    SET_CATEGORIES(s, categories: TemplateCategory[]) {
      s.categories = categories;
    },
    SET_SELECTED_CATEGORY(s, category: string | null) {
      s.selectedCategory = category;
    },
    SET_DRAGGED_TEMPLATE(s, template: Template | null) {
      s.draggedTemplate = template;
    },
    SET_PREVIEW_TEMPLATE(s, template: Template | null) {
      s.previewTemplate = template;
    },
    SET_PENDING_TEMPLATE(
      s,
      pending: { projectId: string; template: Template } | null
    ) {
      s.pendingTemplate = pending;
    },
    SET_GALLERY_OPEN(s, open: boolean) {
      s.galleryOpen = open;
    },
    SET_TAB(s, tab: PanelTab) {
      s.tab = tab;
    },
  },
  actions: {
    async getTemplates({ commit }): Promise<void> {
      const res = await AxiosClient.get("/templates");
      commit("SET_CATEGORIES", res.data?.data?.categories ?? []);
    },
  },
};

export default data;
