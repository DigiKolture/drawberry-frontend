# 06: First working Assistant: ask for a text or style change

**What to build:** The first end-to-end Assistant. In the editor, the user opens the Assistant drawer, asks for a change ("make the headline warmer, and bigger"), and watches the text and style changes land live on the Canvas. Each reply shows "N changes ▸" to open what it changed. The Conversation is saved and shared with the Workspace. In this ticket the Assistant can only set text and set styles. Later tickets add the other change types.

**Blocked by:** 01, 02

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 1, option A at 320px.

Backend (the engine):
- [x] An AI **provider interface** (messages, attachments and a tool catalogue in; streamed text and tool calls out). No provider-specific types leak past it. One real provider adapter, chosen for the first round of the hand-run prompt set. Tests use a scripted fake.
- [x] Conversation (one per project, belongs to its Workspace) and Turn storage:
  - sender, message, reply text, change summary, follow-ups
  - status: running, done, stopped, failed or reverted
  - token usage
  - timestamps
- [x] Start a Turn: returns a Server-Sent Events stream of reply text, each applied change with the resulting element state, and a final event with the change summary and status.
- [x] Change catalogue for this ticket: **set text content** and **set style property**. Every change is checked against the element model and the per-tag allowed styles. A style change carries both desktop and mobile values unless the user asked for one breakpoint. Rejected changes are reported back to the AI and never applied.
- [x] The backend applies accepted changes to the stored design.
- [x] One running Turn per project, enforced in the database. A second start gets 409, naming who is running it.
- [x] Read the Conversation (paged Turns, plus the running Turn). 404 for non-members of the Workspace.
- [x] Tokens are recorded per Turn.
- [x] **Shared stream examples:** a set of example event sequences (at least a simple edit and a failed Turn) that both sides' tests use.

Frontend:
- [x] The Assistant is the **first** icon in the left bar and opens a 320px drawer: messages with the sender's avatar and name, short replies, "N changes ▸" opening the change list under each reply, and a composer.
- [x] Before sending, pending manual edits are saved. During the Turn the Canvas and style panels are locked (no progress pill yet; that's ticket 07).
- [x] Streamed changes update the affected elements on the Canvas live.
- [x] After the Turn ends, the changed Sections reload from the backend, and the email recompiles and saves (Source hash goes from stale to current).
- [x] A 409 shows "X is using the Assistant…" and disables the composer until that Turn ends.
- [x] The Conversation loads on opening the project, including for a teammate.

Tests:
- [x] Backend (HTTP seam, AI faked):
  - a Turn applies text and style changes that read back correctly
  - a disallowed style is rejected
  - both breakpoints are set
  - 409 on a second Turn
  - Conversation 404 for non-members
  - usage is recorded
  - a failed AI call leaves a consistent design and a failed Turn
  - the stream matches the shared examples
- [x] Frontend app tests (shared examples replayed):
  - sending saves first, then locks
  - changes appear on the Canvas
  - "N changes ▸" opens the list
  - reload and recompile happen after the Turn
  - 409 shows the message

## Comments

- Done in backend `b15eac4` and frontend (this commit), branch `feature/assistant`.
  - Provider: Claude (`claude-opus-5-5`) via the Anthropic SDK with server-side refusal fallbacks. It reads `ANTHROPIC_API_KEY` on first use; the API starts without it. Not run against the real API yet: the hand-run prompt set is still to do.
  - Per-tag allowed styles = what the style panel edits (typography, spacing, background colour, borders, shadow on block/text tags; width, height, radius, spacing on `img`). Layout properties are rejected.
  - Text changes are plain text (no `<`/`>`; newlines become `<br>`). Style values are checked per property.
  - A failed Turn keeps the changes that already landed and says so; nothing is rolled back (checkpoints come in 08).
  - Changes land one by one: the adapter yields each tool call when its block closes, and the engine applies it straight away.
  - Shared stream examples: `drawberry-backend/test/assistant/turn-stream-examples.json`, with an identical copy in `tests/app/support/`. The backend test fails if the copies differ (when both repos are checked out side by side). `UPDATE_STREAM_EXAMPLES=1` regenerates the `events` from a real run; review the diff before keeping it.
  - The Canvas also locks while a teammate's Turn runs (autosave paused), then reloads when it ends.
  - The local undo stack is cleared when a Turn starts, so an undo can't send the old design back over the Turn's changes (ticket 08 builds Cmd+Z on it).
  - Earlier Turns go to the AI as plain message/reply history.
  - A Turn still "running" after 30 minutes counts as failed when the next one starts, so a crashed server can't block the project forever.
  - Follow-ups are stored and sent but not shown as chips (ticket 09). The Brand kit isn't sent to the AI yet (ticket 10).
  - The drawer shows the latest 20 Turns; paging older ones (`before`) exists in the API but has no UI yet.
  - Backend fix on the way: `Project.components` now declares its array type, because under vitest (no decorator metadata) it loaded as a single ref.
  - Pre-existing failures, not from this ticket: `tests/app/harness.spec.ts` "holds a stream open…" (a stray `apis.google.com` request; fails on the previous commit too), `tests/unit/example.spec.ts` (missing HelloWorld), and the backend's old mocha suites under `test/user/` (`before is not defined`).
