import { ActionTree } from "vuex";
import { RootState } from "@/store/types";
import { ToastState } from "@/store/modules/toast/types";

const dataDefault = {
  action: "",
  actionName: "",
  body: null,
};

// One toast shows at a time, so only the latest toast's timer may hide it. Each toast used
// to start its own timer and none was cancelled, so an earlier toast's timer hid a later
// toast early (backlog 29).
let hideTimer: ReturnType<typeof setTimeout> | undefined;

export const actions: ActionTree<ToastState, RootState> = {
  /**
   * @param persistent stay up until the button is used or the toast is closed. By default
   * an error with a button (Retry) is persistent: the user has to be able to act on it.
   */
  showToast(
    { commit },
    {
      message,
      type = "success",
      data = dataDefault,
      timeout = 5000,
      persistent,
    }: {
      message: string;
      type?: string;
      data?: typeof dataDefault | any;
      timeout?: number;
      persistent?: boolean;
    }
  ) {
    if (hideTimer !== undefined) clearTimeout(hideTimer);
    hideTimer = undefined;
    const stays = persistent ?? (type === "error" && !!data.action);
    commit("SHOW_TOAST", { message, type, data, persistent: stays });
    if (stays) return;
    if (data.action) timeout = 8000;
    hideTimer = setTimeout(() => {
      hideTimer = undefined;
      commit("HIDE_TOAST");
    }, timeout);
  },
};
