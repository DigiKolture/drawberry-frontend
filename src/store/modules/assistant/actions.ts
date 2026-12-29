import { ActionTree } from "vuex";
import { nextTick } from "vue";
import { RootState } from "@/store/types";
import AxiosClient from "@/services/api";
import {
  AssistantState,
  Attachment,
  BrandKitProposal,
  ProposalTarget,
  Conversation,
  QuickAction,
  RevertPreview,
  Scope,
  SendRequest,
  Turn,
  TurnChangeKind,
  TurnEvent,
} from "@/store/modules/assistant/types";
import { CanvasSaveStatus } from "@/store/modules/canvas/types";
import { streamTurn } from "@/composables/assistant/turn-stream";
import { senderName } from "@/composables/assistant/sender";
import { focus } from "@/composables/canvas/focus";
import { subjectLineEditor } from "@/composables/project/subject-line";
import { quickActionLabel, scopeRequest } from "@/composables/assistant/scope";

/**
 * Changes after which the whole design reloads, not just the Sections they name: Sections
 * added, moved or removed, and project styles that reach into every Section (the font).
 */
const WHOLE_DESIGN_CHANGES: TurnChangeKind[] = [
  "section-insert",
  "section-write",
  "section-remove",
  "section-move",
  "section-duplicate",
  "project-style",
];

/** How often to check whether someone else's Turn has ended. */
export const BUSY_POLL_MS = 3000;

let busyPoll: ReturnType<typeof setTimeout> | null = null;

/** What Stop needs to know about my running Turn. */
interface MyTurn {
  /** Its stream, which Stop ends here once the backend has stopped the Turn. */
  stream: AbortController;
  /** The Turn as Stop's answer left it: it ends the Turn if the stream hasn't yet. */
  stopped: Turn | null;
  /** Stop was pressed before the backend named the Turn: send it once it does. */
  stopWhenNamed: boolean;
}

let myTurn: MyTurn | null = null;

/** The Canvas as it was before a Revert preview replaced it, for Cancel to put back. */
interface BeforePreview {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  components: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  style: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  generalStyle: any;
  subjectLine: string;
  saveStatus: CanvasSaveStatus;
  hasWorkspaceComponent: boolean;
}

let beforePreview: BeforePreview | null = null;

const REVERT_FAILED = "That reply couldn't be reverted. Try again.";

const readRevertPreview = async (
  projectId: string,
  turnId: string
): Promise<RevertPreview> =>
  (
    await AxiosClient.get(
      `/projects/${projectId}/turns/${turnId}/revert-preview`
    )
  ).data.data;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const messageOf = (err: any, fallback: string): string =>
  err?.response?.data?.message || fallback;

/**
 * How a stopped Turn ended. Stop can answer before the backend saved what the Turn did
 * (it ran on another server, say): what streamed here is then the better record.
 */
const stoppedEnding = (answer: Turn, streamed: Turn | null): Turn => {
  if (!streamed) return answer;
  return {
    ...answer,
    reply: answer.reply || streamed.reply,
    changes:
      answer.changes.length >= streamed.changes.length
        ? answer.changes
        : streamed.changes,
  };
};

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
const pendingTurn = (
  message: string,
  scope: Scope | null,
  quickAction: QuickAction | null,
  attachments: Attachment[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  me: any
): Turn => ({
  id: "",
  status: "running",
  message,
  scope,
  quickAction,
  attachments,
  reply: "",
  changes: [],
  followUps: [],
  proposals: [],
  error: "",
  usage: { inputTokens: 0, outputTokens: 0 },
  sender: me
    ? { id: me.id, firstName: me.firstName, lastName: me.lastName }
    : null,
  createdAt: new Date().toISOString(),
  endedAt: null,
});

export const actions: ActionTree<AssistantState, RootState> = {
  /**
   * The backend's guess at each uploaded image's role, before it's sent: a screenshot of
   * a whole email or page is a Reference, anything else goes in the email.
   */
  async guessAttachmentRoles({ state }, urls: string[]): Promise<Attachment[]> {
    if (!state.projectId) return [];
    const res = await AxiosClient.post(
      `/projects/${state.projectId}/attachments/roles`,
      { urls }
    );
    return res.data.data.roles;
  },

  /**
   * Confirm a reply's Brand kit proposal: "brand-kit" updates the Workspace's kit (and
   * this email where it used the old value), "this-email" changes only this design.
   * When the design changed, the Canvas reloads it. Throws the backend's message.
   */
  async applyProposal(
    { state, commit, dispatch, getters },
    {
      turnId,
      proposalId,
      to,
    }: { turnId: string; proposalId: string; to: ProposalTarget }
  ): Promise<BrandKitProposal> {
    const projectId = state.projectId;
    if (!projectId || !getters.idle) throw new Error("Wait for the Assistant.");
    // The backend changes the stored design: anything edited here goes first.
    await dispatch("canvas/updateProjectComponentsAndStyles", null, {
      root: true,
    });
    let data;
    try {
      data = (
        await AxiosClient.post(
          `/projects/${projectId}/turns/${turnId}/proposals/${proposalId}/apply`,
          { to }
        )
      ).data.data;
    } catch (err) {
      throw new Error(messageOf(err, "That change couldn't be applied."));
    }
    commit("UPDATE_PROPOSAL", { turnId, proposal: data.proposal });
    commit("workspace/SET_BRAND_KIT", data.brandKit, { root: true });
    if (data.designChanged) {
      // The undo stack holds the design from before the change.
      commit("SET_UNDOABLE_TURN", null);
      commit("history/RESET_HISTORY_STACK", {}, { root: true });
      try {
        await dispatch("canvas/reloadSections", null, { root: true });
        await afterRender();
        await dispatch("canvas/recompileAndStore", null, { root: true });
      } catch {
        commit(
          "SET_ERROR",
          "Applied, but the email couldn't be reloaded. Reopen the project to see it."
        );
      }
    }
    return data.proposal;
  },

  /** Load the project's Conversation, on opening it (a teammate's too). */
  async open({ commit, dispatch }, projectId: string): Promise<void> {
    stopBusyPoll();
    commit("RESET", projectId);
    await dispatch("refresh");
  },

  close({ commit }): void {
    stopBusyPoll();
    beforePreview = null;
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
   * A plain string is sent without a Scope (a follow-up chip, the empty-project prompt);
   * a Quick action sends no message, as the backend writes it.
   */
  async send(
    { state, commit, dispatch, getters, rootGetters },
    request: string | SendRequest
  ): Promise<void> {
    const {
      message = "",
      scope = null,
      quickAction,
      attachments = [],
    }: SendRequest = typeof request === "string"
      ? { message: request }
      : request;
    const projectId = state.projectId;
    if (!projectId || !getters.canSend) return;
    if (!quickAction && !message.trim()) return;
    const body: Record<string, unknown> = quickAction
      ? {
          quickAction: quickAction.option
            ? quickAction
            : { kind: quickAction.kind },
        }
      : { message };
    if (scope) body.scope = scopeRequest(scope);
    // A Quick action takes no images.
    const images = quickAction ? [] : attachments;
    if (images.length) body.attachments = images;
    commit("SET_ERROR", "");
    commit("SET_UNDOABLE_TURN", null);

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
    const turnNow: MyTurn = {
      stream: new AbortController(),
      stopped: null,
      stopWhenNamed: false,
    };
    myTurn = turnNow;
    // The backend owns the design until the Turn ends: an undo reaching back past it
    // would send the old design over its changes.
    commit("history/RESET_HISTORY_STACK", {}, { root: true });
    commit(
      "SET_RUNNING_TURN",
      pendingTurn(
        quickAction ? quickActionLabel(quickAction) : message,
        scope,
        quickAction ?? null,
        images,
        rootGetters["auth/authUser"]
      )
    );

    const changedSections = new Set<string>();
    // See WHOLE_DESIGN_CHANGES.
    let wholeDesign = false;
    let finished: Turn | null = null;
    let ended = false;
    let lost = false;
    try {
      const result = await streamTurn(
        projectId,
        body,
        (event: TurnEvent) => {
          switch (event.event) {
            case "turn":
              commit("SET_RUNNING_TURN", { ...event.data.turn });
              if (turnNow.stopWhenNamed) {
                turnNow.stopWhenNamed = false;
                commit("SET_STOPPING", false);
                dispatch("stop");
              }
              break;
            case "text":
              commit("APPEND_REPLY", event.data.delta);
              break;
            case "progress":
              commit("SET_PROGRESS", event.data.progress);
              break;
            case "proposal":
              commit("ADD_PROPOSAL", event.data.proposal);
              break;
            case "change": {
              const { change, element, sections, order, style, subjectLine } =
                event.data;
              commit("ADD_CHANGE", change);
              if (element) {
                commit(
                  "canvas/APPLY_ASSISTANT_CHANGE",
                  { sectionId: change.sectionId, element },
                  { root: true }
                );
              }
              if (sections || order) {
                dispatch(
                  "canvas/applyAssistantSections",
                  { sections, order },
                  { root: true }
                );
              }
              if (style || subjectLine !== undefined) {
                dispatch(
                  "canvas/applyAssistantProject",
                  { style, subjectLine },
                  { root: true }
                );
              }
              if (change.sectionId) changedSections.add(change.sectionId);
              if (WHOLE_DESIGN_CHANGES.includes(change.kind))
                wholeDesign = true;
              break;
            }
            case "end":
              ended = true;
              finished = event.data.turn;
              commit("FINISH_TURN", event.data.turn);
              break;
          }
        },
        { signal: turnNow.stream.signal }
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
      } else if (!ended && !turnNow.stopped) {
        lost = true;
      }
    } catch {
      // Stop ends the stream here on purpose; anything else lost touch.
      if (!turnNow.stopped) lost = true;
    }

    if (turnNow.stopped && !ended) {
      // Stopped: the backend's answer is how the Turn ended.
      const turn = stoppedEnding(turnNow.stopped, state.runningTurn);
      finished = turn;
      commit("FINISH_TURN", turn);
      turn.changes.forEach((change) => {
        if (change.sectionId) changedSections.add(change.sectionId);
        if (WHOLE_DESIGN_CHANGES.includes(change.kind)) wholeDesign = true;
      });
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
      } else if (wholeDesign || changedSections.size > 0) {
        await dispatch(
          "canvas/reloadSections",
          wholeDesign ? null : [...changedSections],
          { root: true }
        );
        await afterRender();
        await dispatch("canvas/recompileAndStore", null, { root: true });
      }
      // A gap Turn's new Sections sit in the gap now: it moves below the last of
      // them, so "add another" goes after what was just added.
      if (scope?.type === "gap" && state.gap && finished) {
        const added = new Set(
          (finished as Turn).changes
            .filter((c) => /^section-(insert|write|duplicate)$/.test(c.kind))
            .map((c) => c.sectionId)
        );
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const sections: any[] = rootGetters["canvas/workspaceComponents"];
        const last = [...sections].reverse().find((s) => added.has(s.id));
        if (last) commit("SET_GAP", { after: last.id });
      }
      // Until anything else is edited, Cmd+Z takes the whole Turn back.
      if (!lost && finished?.id && finished.changes.length > 0) {
        commit("SET_UNDOABLE_TURN", finished.id);
      }
    } catch {
      commit(
        "SET_ERROR",
        "The Assistant's changes are saved, but the email couldn't be recompiled. It will be on your next save."
      );
    } finally {
      myTurn = null;
      commit("SET_PROGRESS", null);
      commit("SET_STOPPING", false);
      commit("SET_LOCKED", false);
    }
  },

  /** "✦ Insert here": the gap below `after` (null: the top) becomes the Scope. */
  chooseGap({ commit }, after: string | null): void {
    const { removeFocus, removeCurrentFocus } = focus();
    removeCurrentFocus();
    removeFocus();
    commit("SET_GAP", { after });
    commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "assistant", { root: true });
  },

  /** The chip's ✕: nothing selected, so the next Turn can change the whole design. */
  clearScope({ commit }): void {
    const { removeFocus, removeCurrentFocus } = focus();
    removeCurrentFocus();
    removeFocus();
    commit("SET_GAP", null);
  },

  /** "Ask…": open the drawer with the selected text as the Scope, ready to type. */
  ask({ commit }): void {
    commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "assistant", { root: true });
    commit("SET_FOCUS_COMPOSER", true);
  },

  /** A Quick action on the selected text: a Turn scoped to it, with a preset message. */
  async quickAction({ dispatch, getters }, quickAction: QuickAction) {
    const scope: Scope | null = getters.scope;
    if (scope?.type !== "element") return;
    await dispatch("send", { quickAction, scope });
  },

  /**
   * Preview reverting a Turn: the Canvas shows the design as it was before it, read-only,
   * until Cancel or Revert. Pending edits are saved first, so what Revert would drop is
   * told right.
   */
  async previewRevert(
    { state, commit, dispatch, getters, rootState },
    turnId: string
  ): Promise<void> {
    const projectId = state.projectId;
    if (!projectId || !getters.canRevert) return;
    commit("SET_ERROR", "");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const canvas = (rootState as any).canvas;

    let preview: RevertPreview;
    try {
      await subjectLineEditor().flush();
      if (canvas.saveStatus !== CanvasSaveStatus.SAVED) {
        await dispatch("canvas/updateProjectComponentsAndStyles", null, {
          root: true,
        });
      }
      preview = await readRevertPreview(projectId, turnId);
    } catch (err) {
      commit("SET_ERROR", messageOf(err, REVERT_FAILED));
      return;
    }
    if (projectId !== state.projectId || !getters.canRevert) return;
    await dispatch("showPreview", preview);
  },

  /** Put the Canvas into the read-only preview of the design before a Turn. */
  async showPreview(
    { commit, dispatch, rootState, rootGetters },
    preview: RevertPreview
  ): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const canvas = (rootState as any).canvas;
    const { removeFocus, removeCurrentFocus } = focus();
    removeCurrentFocus();
    removeFocus();
    beforePreview = {
      components: canvas.workspaceComponents,
      style: canvas.style,
      generalStyle: canvas.generalStyle,
      subjectLine: rootGetters["projects/project"]?.subjectLine ?? "",
      saveStatus: canvas.saveStatus,
      hasWorkspaceComponent: canvas.hasWorkspaceComponent,
    };
    commit("SET_GAP", null);
    commit("SET_PREVIEW", preview);
    await dispatch("canvas/showDesign", preview.design, { root: true });
  },

  /** Leave the preview: the Canvas is back exactly as it was, and nothing was sent. */
  cancelRevert({ commit }): void {
    const before = beforePreview;
    beforePreview = null;
    if (before) {
      const { saveStatus } = before;
      commit(
        "canvas/SET_WORKSPACE_COMPONENTS",
        { components: before.components, saveStatus },
        { root: true }
      );
      commit(
        "canvas/SET_HAS_WORKSPACE_COMPONENTS",
        before.hasWorkspaceComponent,
        { root: true }
      );
      commit(
        "canvas/SET_STYLE",
        { style: before.style, saveStatus },
        { root: true }
      );
      commit("canvas/SET_GENERAL_STYLE", before.generalStyle, { root: true });
      commit("projects/SET_SUBJECT_LINE", before.subjectLine, { root: true });
    }
    commit("SET_PREVIEW", null);
  },

  /** Revert the previewed Turn. If the backend refuses, the preview closes and says why. */
  async confirmRevert({ state, commit, dispatch }): Promise<void> {
    const preview = state.preview;
    if (!preview || state.reverting) return;
    commit("SET_REVERTING", true);
    try {
      await dispatch("landRevert", preview.turnId);
    } catch (err) {
      dispatch("cancelRevert");
      commit("SET_ERROR", messageOf(err, REVERT_FAILED));
    } finally {
      commit("SET_REVERTING", false);
    }
  },

  /**
   * Cmd+Z right after my Turn: revert it in one step. If the backend says it would drop
   * more than that Turn (a teammate's Turn or edits since), show the preview instead.
   */
  async revertLatest({ state, commit, dispatch, getters }): Promise<void> {
    const projectId = state.projectId;
    const turnId = state.undoableTurnId;
    if (!projectId || !turnId || !getters.canRevert) return;
    commit("SET_ERROR", "");
    commit("SET_REVERTING", true);
    try {
      const preview = await readRevertPreview(projectId, turnId);
      const { laterTurns, manualEdits } = preview.drops;
      if (laterTurns > 0 || manualEdits) {
        commit("SET_UNDOABLE_TURN", null);
        commit("SET_REVERTING", false);
        await dispatch("showPreview", preview);
        return;
      }
      await dispatch("landRevert", turnId);
    } catch (err) {
      commit("SET_ERROR", messageOf(err, REVERT_FAILED));
    } finally {
      commit("SET_REVERTING", false);
    }
  },

  /**
   * Revert a Turn on the backend, then show the design as it now is and recompile it.
   * Throws if the backend refuses, with nothing changed here.
   */
  async landRevert({ state, commit, dispatch }, turnId: string): Promise<void> {
    const projectId = state.projectId;
    await AxiosClient.post(`/projects/${projectId}/turns/${turnId}/revert`);
    beforePreview = null;
    commit("SET_PREVIEW", null);
    commit("SET_UNDOABLE_TURN", null);
    // The undo stack holds edits the Revert just dropped.
    commit("history/RESET_HISTORY_STACK", {}, { root: true });
    try {
      const project = (await AxiosClient.get(`/projects/${projectId}`)).data
        .data.project;
      await dispatch(
        "canvas/showDesign",
        {
          components: project.components,
          style: project.style,
          subjectLine: project.subjectLine,
          saveStatus: CanvasSaveStatus.SAVED,
        },
        { root: true }
      );
      await dispatch("refresh").catch(() => undefined);
      await afterRender();
      await dispatch("canvas/recompileAndStore", null, { root: true });
    } catch {
      commit(
        "SET_ERROR",
        "Reverted, but the email couldn't be reloaded. Reopen the project to see it."
      );
    }
  },

  /**
   * Stop my running Turn (the pill's Stop and the composer's do the same). The backend
   * keeps what it already applied; once it answers, the Turn ends here and the Canvas
   * unlocks after the usual reload and recompile.
   */
  async stop({ state, commit }): Promise<void> {
    const turn = state.runningTurn;
    const running = myTurn;
    if (!running || !turn || state.stopping) return;
    commit("SET_STOPPING", true);
    commit("SET_ERROR", "");
    if (!turn.id) {
      running.stopWhenNamed = true;
      return;
    }
    try {
      const res = await AxiosClient.post(
        `/projects/${state.projectId}/turns/${turn.id}/stop`
      );
      if (running !== myTurn) return; // that Turn already ended
      running.stopped = res.data.data.turn;
      running.stream.abort();
    } catch {
      if (running !== myTurn) return;
      commit("SET_STOPPING", false);
      commit("SET_ERROR", "The Assistant couldn't be stopped. Try again.");
    }
  },
};
