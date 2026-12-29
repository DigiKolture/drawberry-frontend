# 08: Checkpoints and Revert

**What to build:** Any Assistant reply can be reverted. Clicking Revert first shows a read-only preview of the email as it would be, with a banner ("Previewing… this drops 1 Assistant change and 2 of your edits [Cancel] [Revert]"), and the replies that would be lost fade out in the chat. Confirming restores the design exactly as it was before that Turn. Cmd+Z right after a Turn reverts it in one step. Revert works after a reload and for teammates.

**Blocked by:** 06

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 5, option C, with B's faded replies.

- [x] Each Turn stores a **checkpoint** when it starts: the whole design (all Sections, project style, Subject line, Preview text).
- [x] Revert preview API: returns a Turn's checkpoint plus what would be lost (later Turns, and whether manual edits happened since). It changes nothing.
- [x] Revert API: restores the checkpoint exactly, and marks that Turn and every later one reverted. Refused (409) while a Turn is running.
- [x] Every reply shows Revert. Clicking it puts the Canvas into a read-only preview of the checkpoint, with the banner and Cancel / Revert. Replies that would be lost fade out.
- [x] Cancel leaves everything as it was. Confirm reloads the design and recompiles.
- [x] Reverted Turns stay in the Conversation, marked as reverted.
- [x] The local undo stack is cleared when a Turn starts. Cmd+Z right after a Turn (no later edits) reverts it directly without the preview.
- [x] Backend tests:
  - preview changes nothing
  - Revert restores Sections, style, Subject line and Preview text exactly
  - later Turns are marked reverted
  - Revert is refused while a Turn runs
  - a teammate can revert
- [x] Frontend app tests: the preview is read-only with the banner and faded replies, Cancel sends nothing, Confirm reloads, and Cmd+Z after a Turn reverts it.

Notes:
- "What would be lost" says whether hand edits happened since, not how many: each Turn
  stores a fingerprint of the design at its start and end, and the preview compares
  them. The banner reads "…drops 1 later Assistant change and the edits made by hand
  since."
- Not yet checked against the real editor and backend together: if the editor's save
  after a Turn rewrites the Section JSON in any way, every preview would report hand
  edits. One manual run settles it.
- Cmd+Z after my Turn asks the backend first. If reverting would drop more than that
  Turn (a teammate's Turn, or edits since), it shows the preview instead.
- A teammate's open Canvas doesn't refresh when someone else reverts. The same is true
  of hand edits today.
- Revert and Turn start each claim the project and then check for the other, so a Turn
  can't start while a Revert is restoring.
