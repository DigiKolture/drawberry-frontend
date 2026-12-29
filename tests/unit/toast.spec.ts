import { actions } from "@/store/modules/toast/actions";
import { mutations } from "@/store/modules/toast/mutations";
import { state as initialState } from "@/store/modules/toast/index";
import { ToastState } from "@/store/modules/toast/types";

// Toasts (backlog 29): only the latest toast's timer may hide it, and an error with a
// button (Retry) stays until it's used or closed.

const makeStore = () => {
  const state: ToastState = JSON.parse(JSON.stringify(initialState));
  const commit = (type: string, payload?: any) =>
    (mutations as any)[type](state, payload);
  const show = (payload: any) =>
    (actions as any).showToast({ commit, state }, payload);
  return { state, show };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("toasts", () => {
  it("hides a toast after its own timeout", () => {
    const { state, show } = makeStore();
    show({ message: "Saved" });
    expect(state.visible).toBe(true);
    jest.advanceTimersByTime(5000);
    expect(state.visible).toBe(false);
  });

  it("doesn't let an earlier toast's timer hide a later one", () => {
    const { state, show } = makeStore();
    show({ message: "First" });
    jest.advanceTimersByTime(4000);
    show({ message: "Second" });
    jest.advanceTimersByTime(1500); // the first toast's 5s would be up now
    expect(state.visible).toBe(true);
    expect(state.message).toBe("Second");
    jest.advanceTimersByTime(3500);
    expect(state.visible).toBe(false);
  });

  it("keeps an error with Retry up until it's used or closed", () => {
    const { state, show } = makeStore();
    show({ message: "Saved" });
    show({
      message: "Image failed to upload.",
      type: "error",
      data: { action: "retry_image_upload", actionName: "Retry", body: {} },
    });
    expect(state.persistent).toBe(true);
    jest.advanceTimersByTime(60000);
    expect(state.visible).toBe(true);
    (mutations as any).HIDE_TOAST(state);
    expect(state.visible).toBe(false);
  });

  it("still times out a success toast with a button (Undo) after 8s", () => {
    const { state, show } = makeStore();
    show({
      message: "Project deleted.",
      data: { action: "undo_project", actionName: "Undo", body: {} },
    });
    expect(state.persistent).toBe(false);
    jest.advanceTimersByTime(7999);
    expect(state.visible).toBe(true);
    jest.advanceTimersByTime(1);
    expect(state.visible).toBe(false);
  });

  it("lets a new toast replace a persistent one and time out normally", () => {
    const { state, show } = makeStore();
    show({
      message: "Image failed to upload.",
      type: "error",
      data: { action: "retry_image_upload", actionName: "Retry", body: {} },
    });
    show({ message: "Saved" });
    expect(state.persistent).toBe(false);
    jest.advanceTimersByTime(5000);
    expect(state.visible).toBe(false);
  });
});
