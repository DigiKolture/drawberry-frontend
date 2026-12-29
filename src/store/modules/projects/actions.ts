import { ActionTree } from "vuex";
import { ProjectState } from "@/store/modules/projects/types";
import { RootState } from "@/store/types";
import AxiosClient from "@/services/api";
import { fetchAllPages } from "@/services/api/fetch-all-pages";
import { updateDom } from "@/composables/canvas/update_dom";
import router from "@/router";

const baseUrl = "/projects";

export const actions: ActionTree<ProjectState, RootState> = {
  getProjects({ commit }): Promise<void> {
    const params = {
      sort: "-updatedAt",
    };
    // Every page: the endpoint returns 10 rows unless asked for more (backlog 27).
    return fetchAllPages(
      (pageParams) =>
        AxiosClient.get(`${baseUrl}`, { params: pageParams }).then(
          (res: any) => res.data
        ),
      params
    )
      .then((data: any) => {
        commit("SET_PROJECTS", data.data.rows);
        commit("SET_FILTERED_PROJECTS", data.data.rows);
        return data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  getProjectComponentsForPreview(_, projectId: string): Promise<void> {
    return AxiosClient.get(`${baseUrl}/${projectId}/preview`)
      .then((res: any) => {
        return res.data.data.project;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  async previewProjectByEmail(_, body: { email: string }): Promise<void> {
    const currentRoute: any = router.currentRoute;
    const projectId = currentRoute._value.params.id;
    return AxiosClient.post(`${baseUrl}/${projectId}/preview/email`, body)
      .then((res: any) => {
        return res.data.data.project;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  storeProject({ commit }, data): Promise<void> {
    return AxiosClient.post(`${baseUrl}`, data)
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

  updateProject({ commit }, { data, id }): Promise<void> {
    return AxiosClient.put(`${baseUrl}/${id}`, data)
      .then((res: any) => {
        commit("SET_PROJECT", res.data.data.project);
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  // Saves only the Subject line; the local copy is already updated as the user types.
  saveSubjectLine(_ctx, { id, subjectLine }): Promise<void> {
    return AxiosClient.put(`${baseUrl}/${id}`, { subjectLine })
      .then(() => undefined)
      .catch((err: any): any => {
        if (err instanceof Error) {
          return Promise.reject(new Error(err.message));
        }
      });
  },
  updateProjectName({ dispatch }, { data, id }): Promise<void> {
    return AxiosClient.put(`${baseUrl}/${id}`, data)
      .then((res: any) => {
        dispatch("getProjects");
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  duplicateProject({ commit, dispatch }, { data, id }): Promise<void> {
    return AxiosClient.post(`${baseUrl}/${id}/duplicate`, data)
      .then((res: any) => {
        dispatch("getProjects");
        return res.data.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },

  deleteProject({ commit, dispatch }, projectId: string): Promise<void> {
    return AxiosClient.delete(`${baseUrl}/${projectId}`)
      .then((res: any) => {
        dispatch("getProjects");
        return res.data;
      })
      .catch((err: any): any => {
        if (err instanceof Error) {
          const message = err.message;
          return Promise.reject(new Error(message));
        }
      });
  },
  undoDeletedProject({ commit }, projectId: string): Promise<void> {
    return AxiosClient.post(`${baseUrl}/${projectId}/undo/delete`)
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
};
