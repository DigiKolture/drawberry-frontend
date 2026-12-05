import { ActionTree } from "vuex";
import { nextTick } from "vue";
import { RootState } from "@/store/types";
import AxiosClient from "@/services/api";
import {
  AssistantState,
  Conversation,
  Turn,
  TurnEvent,
} from "@/store/modules/assistant/types";
import { streamTurn } from "@/composables/assistant/turn-stream";
import { senderName } from "@/composables/assistant/sender";

/** How often to check whether someone else's Turn has ended. */
export const BUSY_POLL_MS = 3000;

let busyPoll: ReturnType<typeof setTimeout> | null = null;

const stopBusyPoll = () => {
  if (busyPoll) clearTimeout(busyPoll);
  busyPoll = null;
};

export const busyMessageFor = (turn: Turn): string =>
  `${senderName(turn.sender)} is using the Assistant…`;

/** Let the Canvas render what just changed before it's measured. */
const afterRender = async () => {
  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
};

const readConversation = async (projectId: string): Promise<Conversation> =>
  (await AxiosClient.get(`/projects/${projectId}/conversation`)).data.data
    .conversation;

/** What the Turn about to run looks like until the backend confirms it. */
const pendingTurn = (message: string, me: any): Turn => ({
  id: "",
  status: "running",
  message,
  reply: "",
  changes: [],
  followUps: [],
  error: "",
  usage: { inputTokens: 0, outputTokens: 0 },
  sender: me
    ? { id: me.id, firstName: me.firstName, lastName: me.lastName }
    : null,
  createdAt: new Date().toISOString(),
  endedAt: null,
});

export const actions: ActionTree<AssistantState, RootState> = {
  /** Load the project's Conversation, on opening it (a teammate's too). */
  async open({ commit, dispatch }, projectId: string): Promise<void> {
    stopBusyPoll();
    commit("RESET", projectId);
    await dispatch("refresh");
  },

  close({ commit }): void {
    stopBusyPoll();
    commit("RESET", null);
  },

  /** Re-read the Conversation. If someone's Turn is running, wait for it to end. */
  async refresh({ state, commit, dispatch }): Promise<void> {
    const projectId = state.projectId;
    if (!projectId) return;
    const conversation = await readConversation(projectId);
    if (projectId !== state.projectId) return; // left the project meanwhile
    commit("SET_CONVERSATION", conversation);
    if (conversation.runningTurn) {
      commit("SET_BUSY_MESSAGE", busyMessageFor(conversation.runningTurn));
      dispatch("waitForRunningTurn");
    }
  },

  /** While someone else's Turn runs, check back until it ends. */
  waitForRunningTurn({ state, commit, dispatch }): void {
    stopBusyPoll();
    const projectId = state.projectId;
    busyPoll = setTimeout(async () => {
      if (!projectId || projectId !== state.projectId) return;
      try {
        const conversation = await readConversation(projectId);
        if (projectId !== state.projectId) return;
        commit("SET_CONVERSATION", conversation);
        if (!conversation.runningTurn) {
          // Their Turn changed the design: show it as it is now.
          await dispatch("canvas/reloadSections", null, { root: true });
          return;
        }
      } catch {
        // Try again on the next tick.
      }
      dispatch("waitForRunningTurn");
    }, BUSY_POLL_MS);
  },

  /**
   * Send a message: save pending edits, lock the Canvas, run the Turn with its changes
   * landing live, then reload the changed Sections and recompile before unlocking.
   */
  async send(
    { state, commit, dispatch, getters, rootGetters },
    message: string
  ): Promise<void> {
    const projectId = state.projectId;
    if (!projectId || !getters.canSend || !message.trim()) return;
    commit("SET_ERROR", "");

    try {
      await dispatch("canvas/updateProjectComponentsAndStyles", null, {
        root: true,
      });
    } catch {
      commit(
        "SET_ERROR",
        "Your latest edits couldn't be saved, so the Assistant didn't start. Try again."
      );
      return;
    }

    commit("SET_LOCKED", true);
    // The backend owns the design until the Turn ends: an undo reaching back past it
    // would send the old design over its changes.
    commit("history/RESET_HISTORY_STACK", {}, { root: true });
    commit(
      "SET_RUNNING_TURN",
      pendingTurn(message, rootGetters["auth/authUser"])
    );

    const changedSections = new Set<string>();
    let ended = false;
    let lost = false;
    try {
      const result = await streamTurn(
        projectId,
        message,
        (event: TurnEvent) => {
          switch (event.event) {
            case "turn":
              commit("SET_RUNNING_TURN", { ...event.data.turn });
              break;
            case "text":
              commit("APPEND_REPLY", event.data.delta);
              break;
            case "change":
              commit("ADD_CHANGE", event.data.change);
              commit(
                "canvas/APPLY_ASSISTANT_CHANGE",
                {
                  sectionId: event.data.change.sectionId,
                  element: event.data.element,
                },
                { root: true }
              );
              changedSections.add(event.data.change.sectionId);
              break;
            case "end":
              ended = true;
              commit("FINISH_TURN", event.data.turn);
              break;
          }
        }
      );
      if (result.ok === false) {
        commit("SET_RUNNING_TURN", null);
        if (result.status === 409) {
          // Someone else's Turn: show it, and wait for it to end.
          commit("SET_BUSY_MESSAGE", result.message);
          await dispatch("refresh").catch(() => dispatch("waitForRunningTurn"));
        } else if (result.message) {
          commit("SET_ERROR", result.message);
        }
      } else if (!ended) {
        lost = true;
      }
    } catch {
      lost = true;
    }

    try {
      if (lost) {
        // The connection dropped but the Turn runs on in the backend. If it's still
        // running, wait for it (the Canvas stays locked); if it ended, catch up.
        commit("SET_RUNNING_TURN", null);
        commit("SET_LOCKED", false);
        commit("SET_ERROR", "Lost touch with the Assistant while it worked.");
        await dispatch("refresh");
        if (state.busyMessage) return;
        commit("SET_LOCKED", true);
        await dispatch("canvas/reloadSections", null, { root: true });
        await afterRender();
        await dispatch("canvas/recompileAndStore", null, { root: true });
      } else if (changedSections.size > 0) {
        await dispatch("canvas/reloadSections", [...changedSections], {
          root: true,
        });
        await afterRender();
        await dispatch("canvas/recompileAndStore", null, { root: true });
      }
    } catch {
      commit(
        "SET_ERROR",
        "The Assistant's changes are saved, but the email couldn't be recompiled. It will be on your next save."
      );
    } finally {
      commit("SET_LOCKED", false);
    }
  },
};
