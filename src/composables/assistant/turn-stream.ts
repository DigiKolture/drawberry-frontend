import { baseURL } from "@/services/api";
import store from "@/store";
import router from "@/router";
import { TurnEvent } from "@/store/modules/assistant/types";

// Start a Turn and read its Server-Sent Events stream. Axios can't stream in the
// browser, so this uses fetch with the same base URL and token as the API client.

export type TurnStreamResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

const parseBlock = (block: string): TurnEvent | null => {
  let event = "";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event: ")) event = line.slice(7);
    else if (line.startsWith("data: ")) data += line.slice(6);
  }
  if (!event || !data) return null;
  return { event, data: JSON.parse(data) } as TurnEvent;
};

/**
 * Start a Turn (`body`: a message or Quick action, and a Scope). Aborting `signal` stops
 * reading it (it rejects with an AbortError).
 */
export async function streamTurn(
  projectId: string,
  body: Record<string, unknown>,
  onEvent: (event: TurnEvent) => void,
  { signal }: { signal?: AbortSignal } = {}
): Promise<TurnStreamResult> {
  const response = await fetch(`${baseURL}/projects/${projectId}/turns`, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: `Bearer ${localStorage.getItem("access-token") || ""}`,
    },
    body: JSON.stringify(body),
  });

  // As with the API client: a lapsed session signs out.
  if (response.status === 401 || response.status === 403) {
    store.commit("auth/LOGOUT");
    await router.push("/login");
    return { ok: false, status: response.status, message: "" };
  }

  if (!response.ok || !response.body) {
    let errorMessage = "The Assistant couldn't start. Try again.";
    try {
      errorMessage = (await response.json()).message || errorMessage;
    } catch {
      // Not JSON: keep the generic message.
    }
    return { ok: false, status: response.status, message: errorMessage };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const event = parseBlock(block);
      if (event) onEvent(event);
    }
  }
  const last = parseBlock(buffer);
  if (last) onEvent(last);
  return { ok: true };
}
