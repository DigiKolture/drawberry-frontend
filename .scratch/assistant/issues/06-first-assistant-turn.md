# 06: First working Assistant: ask for a text or style change

**What to build:** The first end-to-end Assistant. In the editor, the user opens the Assistant drawer, asks for a change ("make the headline warmer, and bigger"), and watches the text and style changes land live on the Canvas. Each reply shows "N changes ▸" to open what it changed. The Conversation is saved and shared with the Workspace. In this ticket the Assistant can only set text and set styles. Later tickets add the other change types.

**Blocked by:** 01, 02

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 1, option A at 320px.

Backend (the engine):
- [ ] An AI **provider interface** (messages, attachments and a tool catalogue in; streamed text and tool calls out). No provider-specific types leak past it. One real provider adapter, chosen for the first round of the hand-run prompt set. Tests use a scripted fake.
- [ ] Conversation (one per project, belongs to its Workspace) and Turn storage:
  - sender, message, reply text, change summary, follow-ups
  - status: running, done, stopped, failed or reverted
  - token usage
  - timestamps
- [ ] Start a Turn: returns a Server-Sent Events stream of reply text, each applied change with the resulting element state, and a final event with the change summary and status.
- [ ] Change catalogue for this ticket: **set text content** and **set style property**. Every change is checked against the element model and the per-tag allowed styles. A style change carries both desktop and mobile values unless the user asked for one breakpoint. Rejected changes are reported back to the AI and never applied.
- [ ] The backend applies accepted changes to the stored design.
- [ ] One running Turn per project, enforced in the database. A second start gets 409, naming who is running it.
- [ ] Read the Conversation (paged Turns, plus the running Turn). 404 for non-members of the Workspace.
- [ ] Tokens are recorded per Turn.
- [ ] **Shared stream examples:** a set of example event sequences (at least a simple edit and a failed Turn) that both sides' tests use.

Frontend:
- [ ] The Assistant is the **first** icon in the left bar and opens a 320px drawer: messages with the sender's avatar and name, short replies, "N changes ▸" opening the change list under each reply, and a composer.
- [ ] Before sending, pending manual edits are saved. During the Turn the Canvas and style panels are locked (no progress pill yet; that's ticket 07).
- [ ] Streamed changes update the affected elements on the Canvas live.
- [ ] After the Turn ends, the changed Sections reload from the backend, and the email recompiles and saves (Source hash goes from stale to current).
- [ ] A 409 shows "X is using the Assistant…" and disables the composer until that Turn ends.
- [ ] The Conversation loads on opening the project, including for a teammate.

Tests:
- [ ] Backend (HTTP seam, AI faked):
  - a Turn applies text and style changes that read back correctly
  - a disallowed style is rejected
  - both breakpoints are set
  - 409 on a second Turn
  - Conversation 404 for non-members
  - usage is recorded
  - a failed AI call leaves a consistent design and a failed Turn
  - the stream matches the shared examples
- [ ] Frontend app tests (shared examples replayed):
  - sending saves first, then locks
  - changes appear on the Canvas
  - "N changes ▸" opens the list
  - reload and recompile happen after the Turn
  - 409 shows the message
