# 08: Checkpoints and Revert

**What to build:** Any Assistant reply can be reverted. Clicking Revert first shows a read-only preview of the email as it would be, with a banner ("Previewing… this drops 1 Assistant change and 2 of your edits [Cancel] [Revert]"), and the replies that would be lost fade out in the chat. Confirming restores the design exactly as it was before that Turn. Cmd+Z right after a Turn reverts it in one step. Revert works after a reload and for teammates.

**Blocked by:** 06

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 5, option C, with B's faded replies.

- [ ] Each Turn stores a **checkpoint** when it starts: the whole design (all Sections, project style, Subject line, Preview text).
- [ ] Revert preview API: returns a Turn's checkpoint plus what would be lost (later Turns, and whether manual edits happened since). It changes nothing.
- [ ] Revert API: restores the checkpoint exactly, and marks that Turn and every later one reverted. Refused (409) while a Turn is running.
- [ ] Every reply shows Revert. Clicking it puts the Canvas into a read-only preview of the checkpoint, with the banner and Cancel / Revert. Replies that would be lost fade out.
- [ ] Cancel leaves everything as it was. Confirm reloads the design and recompiles.
- [ ] Reverted Turns stay in the Conversation, marked as reverted.
- [ ] The local undo stack is cleared when a Turn starts. Cmd+Z right after a Turn (no later edits) reverts it directly without the preview.
- [ ] Backend tests:
  - preview changes nothing
  - Revert restores Sections, style, Subject line and Preview text exactly
  - later Turns are marked reverted
  - Revert is refused while a Turn runs
  - a teammate can revert
- [ ] Frontend app tests: the preview is read-only with the banner and faded replies, Cancel sends nothing, Confirm reloads, and Cmd+Z after a Turn reverts it.
