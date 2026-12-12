# Assistant: decisions so far

From the grilling session on 2026-12-04. Terms are defined in `CONTEXT.md`, and things
left out of v1 are in `deferred.md`. Feature on the gap sheet: "Generate a full email
from a prompt", plus "AI copywriting" and "AI subject lines and preview text".

ADRs: `drawberry-backend/docs/adr/0007` (Revert restores a checkpoint) and `0008`
(the Assistant writes its own Sections).

Starting point: the existing single-prompt AI feature (`gpt-4o-mini` edit ops, in the
Connected apps panel) is scrapped and not used as a base.

1. **One Assistant.** It builds when the design is empty and edits when it isn't. One
   Conversation per project. The new-project screen and the Canvas side panel are two ways
   into the same Conversation.
2. **Sections.** The Assistant uses Component items from the Component library, and writes
   a new Section from scratch when nothing fits.
3. **Saving.** Sections the Assistant writes stay in the project. Any Section can be
   saved by the user ("Save section") as a Saved component item owned by the Workspace.
   Nothing is ever added to the global Component library automatically.
4. **Naming.** Keep the current code names (Component item, Category = `Component`,
   Section = `ProjectComponent`). Renaming is deferred.
5. **Changes land live.** No accept step. Each Turn is one undo step.
6. **Revert** restores the design to how it was before a Turn. Everything after is
   dropped, including manual edits, and the user is warned first.
7. **Scope** is a hard limit. Selecting a Section, element or gap limits the Turn to it (a
   gap means insert here). Nothing selected means the whole design.
8. **Brand kit** (logo, colors, fonts, Voice) is owned by the Workspace and the Assistant
   reads it. It's optional: the Assistant works without one. It's a separate small feature
   the Assistant depends on.
9. **Images:** the user's own first (Brand kit logo, Asset attachments), then stock photos
   (Unsplash/Pexels) to fill the gaps. No image generation in v1.
10. **First prompt:** build right away, and ask one short question first only if the
    prompt is too vague to build from.
11. **Reference screenshots are in v1**, framed as "in the style of", never clone or
    recreate.
12. **Attachment roles:** the Assistant guesses Asset or Reference and shows it on a chip,
    and the user can flip it.
13. **The Conversation is saved and shared** with the Workspace, with each message showing
    who sent it. Revert checkpoints are stored on the server. One Turn at a time per
    project.
14. **The Canvas is locked while a Turn runs.** Stop ends the Turn early and keeps what
    was already applied.
15. **Quick actions** on selected text only (Shorten, Change tone, Translate…). They run
    ordinary Turns.
16. **Usage limits and pricing:** decided before launch, after testing.
17. **MCP:** a separate project later. The engine should be reusable for it.
18. **Subject line:** a new field on the project, used by Export. The Assistant writes the
    Subject line and the Preview text.
19. **Mobile:** the Assistant changes desktop and mobile together (mobile scaled sensibly),
    and changes mobile only when told "on mobile".
20. **Placement (for now):** an "Assistant" icon first in the left icon bar, opening a
    drawer like Add components, Style and Layers. On an empty project, the Assistant's
    prompt shows on the Canvas. Sending it opens the drawer, which stays open. An empty
    project whose Conversation has started opens on the drawer. The right style panel
    stays as it is.
21. **Old AI prompt box:** removed now, as its own small cleanup before any Assistant work
    (frontend form and store bits, backend endpoint and LLM service, OpenAI setup).

**Assumed defaults (say if wrong):**
- If asked for something email can't do (video, forms, animation, non-email-safe fonts),
  the Assistant says so and offers the closest thing that works.
- Which AI model to use is decided by testing. The engine shouldn't be tied to one
  provider.

**Next step after grilling:** draw options for every UI surface this ticket needs, pick
the best, and only then write tickets and split the work.

## UI picks (mockups in `ui/`)
- **Drawer & chat:** option A at 320px wide (B was 360px). Short replies, a folded "N changes ▸"
  list under each reply, Revert next to it, and the sender's name on every message.
- **Empty project:** option B. A big prompt centred on the canvas, with starter pills, a
  line showing which Brand kit will be used, and "or start from components". On send it
  moves into the Assistant drawer.
- **Scope:** option A. Whatever is selected on the canvas becomes the Scope chip in the
  composer, the placeholder changes to match ("Change the hero…"), and ✕ or clicking empty
  canvas clears it. Hovering between Sections shows "✦ Insert here" (gap Scope).
- **Attachments:** option A2. A label under each thumbnail that toggles "In email" ⇄
  "Reference" in one click. A ✕ appears on hover to remove the attachment.
- **Revert:** option C. Clicking Revert first shows a read-only preview of the email as it
  would be, with a banner ("Previewing… this drops N Assistant changes and N of your edits
  [Cancel] [Revert]"). Replies that would be lost fade out in the chat. Nothing changes
  until the user confirms.
- **While working:** the Mix. No dimming. The Section being written glows ("✦ Writing…"),
  and a status pill on the canvas shows progress ("Adding the CTA · 3 of 5") with Stop.
  The chat composer has the same Stop. Clicking the locked canvas shows a short note
  ("Locked while the Assistant works. Press Stop to edit now.") and nudges the pill.
- **Quick actions:** option A. A floating bar above selected text: "✦ Shorten · Longer ·
  Tone ▾ · Translate ▾ · Ask…". Tone includes "Match my Voice". "Ask…" opens the chat with
  that text as the Scope.
- **Brand kit:** option A+. Its home is a new **Workspace settings** page (the same page the
  roles-and-permissions Members work needs, so whichever ships first builds it). From the
  editor:
  - the Style drawer shows a compact Brand kit row that slides the same Brand kit editor
    over the canvas (⤢ opens the full page)
  - the colour picker and font dropdown show Brand kit items first, with "＋ Add to Brand
    kit"
  - the Assistant can change the kit, but asks first: "Update Brand kit" or "Just this
    email"
  Every way in warns that changes apply to every project in the Workspace.
- **Save section:** option A. "★ Save" in the Section toolbar opens a small popover to
  name it and pick a Category (the Assistant can suggest the name), then saves it to the
  Workspace.
  Saved items appear in the Add component drawer under "Your Workspace → ★ Saved", below
  the 7 library Categories, each showing its name and who saved it (from option B's
  mockup).
- **Subject line:** options B + C. The Subject line field goes in the Style drawer next to
  the existing Preview text field (`SidebarPreviewTextStyle.vue`), each with a character
  count and "✦ Suggest" (options in the Voice). The Export dialog shows both again,
  prefilled and editable, as a final check.

All 10 surfaces are picked. Next: write the tickets and split the work.
