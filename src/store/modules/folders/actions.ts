import { ActionTree } from "vuex";
import { FolderState } from "@/store/modules/folders/types";
import { RootState } from "@/store/types";
import AxiosClient from "@/services/api";
import { fetchAllPages } from "@/services/api/fetch-all-pages";

const baseUrl = "/folders";

export const actions: ActionTree<FolderState, RootState> = {
  getFolders({ commit }): Promise<void> {
    return fetchAllPages((params) =>
      AxiosClient.get(`${baseUrl}`, { params }).then((res: any) => res.data)
    )
      .then((data: any) => {
        commit("SET_FOLDERS", data.data.rows);
        return data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  getFolderProjects({ commit }, folderId): Promise<void> {
    return fetchAllPages((params) =>
      AxiosClient.get(`${baseUrl}/${folderId}/projects`, { params }).then(
        (res: any) => res.data
      )
    )
      .then((data: any) => {
        commit("projects/SET_PROJECTS", data.data.rows, { root: true });
        return data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  storeFolder({ commit, dispatch }, data): Promise<void> {
    return AxiosClient.post(`${baseUrl}`, data)
      .then((res: any) => {
        dispatch("getFolders");
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  updateFolder({ commit, dispatch }, { data, id }): Promise<void> {
    return AxiosClient.put(`${baseUrl}/${id}`, data)
      .then((res: any) => {
        dispatch("getFolders");
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  duplicateFolder({ commit }, { data, id }): Promise<void> {
    return AxiosClient.post(`${baseUrl}/${id}/duplicate`, data)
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

  deleteFolder({ commit, dispatch }, folderId: string): Promise<void> {
    return AxiosClient.delete(`${baseUrl}/${folderId}`)
      .then((res: any) => {
        dispatch("getFolders");
        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  undoDeletedFolder({ commit, dispatch }, folderId: string): Promise<void> {
    return AxiosClient.post(`${baseUrl}/${folderId}/undo/delete`)
      .then((res: any) => {
        dispatch("getFolders");
        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
};
