import { ActionTree } from "vuex";
import AxiosClient from "@/services/api";
import { RootState } from "@/store/types";
import {
  applyBrandKitUpdate,
  BrandFontRole,
  BrandKit,
  BrandKitUpdate,
  emptyBrandKit,
  nextBrandColorName,
  sameColor,
  SavedComponentItem,
  SaveSection,
  WorkspaceState,
} from "@/store/modules/workspace/types";

const brandKitUrl = (workspaceId: string) =>
  `/workspaces/${workspaceId}/brand-kit`;
const savedComponentItemsUrl = (workspaceId: string) =>
  `/workspaces/${workspaceId}/saved-component-items`;

/** Surface the backend's message so the UI can show a clear error. */
const toError = (err: any): Error =>
  new Error(
    err?.response?.data?.message ||
      (err instanceof Error ? err.message : "Something went wrong")
  );

// Edits apply locally at once and save in the background. Only the newest save's reply
// is applied, so a slow earlier reply can't undo a later edit.
let latestSave = 0;

export const actions: ActionTree<WorkspaceState, RootState> = {
  fetchBrandKit({ commit, getters }): Promise<BrandKit> {
    const workspaceId = getters.workspaceId;
    if (!workspaceId) return Promise.reject(new Error("No Workspace"));
    return AxiosClient.get(brandKitUrl(workspaceId))
      .then((res: any) => {
        const brandKit: BrandKit = res.data.data.brandKit;
        commit("SET_BRAND_KIT", brandKit);
        commit("SET_WORKSPACE_NAME", res.data.data.workspace?.name ?? "");
        return brandKit;
      })
      .catch((err: any) => Promise.reject(toError(err)));
  },

  updateBrandKit(
    { commit, getters, dispatch },
    update: BrandKitUpdate
  ): Promise<BrandKit> {
    const workspaceId = getters.workspaceId;
    if (!workspaceId) return Promise.reject(new Error("No Workspace"));
    const save = ++latestSave;
    commit(
      "SET_BRAND_KIT",
      applyBrandKitUpdate(getters.brandKit || emptyBrandKit(), update)
    );
    return AxiosClient.patch(brandKitUrl(workspaceId), update)
      .then((res: any) => {
        const brandKit: BrandKit = res.data.data.brandKit;
        if (save === latestSave) commit("SET_BRAND_KIT", brandKit);
        return brandKit;
      })
      .catch((err: any) => {
        const error = toError(err);
        if (save === latestSave) {
          dispatch(
            "toast/showToast",
            { message: `Brand kit not saved: ${error.message}`, type: "error" },
            { root: true }
          );
          dispatch("fetchBrandKit").catch(() => undefined);
        }
        return Promise.reject(error);
      });
  },

  /**
   * "✦ Fill this in with the Assistant": one part of the kit (colours, fonts or Voice)
   * read from the user's own words. Saves nothing; the user confirms it first.
   */
  draftBrandKit(
    { getters },
    { part, answer }: { part: "colors" | "fonts" | "voice"; answer: string }
  ): Promise<BrandKitUpdate> {
    const workspaceId = getters.workspaceId;
    if (!workspaceId) return Promise.reject(new Error("No Workspace"));
    return AxiosClient.post(`${brandKitUrl(workspaceId)}/draft`, {
      part,
      answer,
    })
      .then((res: any) => res.data.data.draft as BrandKitUpdate)
      .catch((err: any) => Promise.reject(toError(err)));
  },

  /** Add a colour under the next free name, unless the kit already has it. */
  addBrandColor({ getters, dispatch }, value: string): Promise<unknown> {
    const colors = (getters.brandKit || emptyBrandKit()).colors;
    if (
      colors.some((color: { value: string }) => sameColor(color.value, value))
    )
      return Promise.resolve();
    return dispatch("updateBrandKit", {
      colors: [
        ...colors,
        { name: nextBrandColorName(colors), value: value.toUpperCase() },
      ],
    });
  },

  setBrandFont(
    { dispatch },
    { role, family }: { role: BrandFontRole; family: string }
  ): Promise<unknown> {
    return dispatch("updateBrandKit", { fonts: { [role]: family } });
  },

  fetchSavedComponentItems({ commit, getters }): Promise<SavedComponentItem[]> {
    const workspaceId = getters.workspaceId;
    if (!workspaceId) return Promise.reject(new Error("No Workspace"));
    return AxiosClient.get(savedComponentItemsUrl(workspaceId))
      .then((res: any) => {
        const items: SavedComponentItem[] = res.data.data.savedComponentItems;
        commit("SET_SAVED_COMPONENT_ITEMS", items);
        return items;
      })
      .catch((err: any) => Promise.reject(toError(err)));
  },

  /** Save a Section to the Workspace as a Saved component item. */
  saveSection(
    { commit, getters },
    section: SaveSection
  ): Promise<SavedComponentItem> {
    const workspaceId = getters.workspaceId;
    if (!workspaceId) return Promise.reject(new Error("No Workspace"));
    return AxiosClient.post(savedComponentItemsUrl(workspaceId), section)
      .then((res: any) => {
        const item: SavedComponentItem = res.data.data.savedComponentItem;
        commit("ADD_SAVED_COMPONENT_ITEM", item);
        return item;
      })
      .catch((err: any) => Promise.reject(toError(err)));
  },
};
