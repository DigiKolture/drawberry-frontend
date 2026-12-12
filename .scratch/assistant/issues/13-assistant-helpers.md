# 13: Assistant helpers: Suggest and Brand kit proposals

**What to build:** Small ways the Assistant helps without changing anything until the user picks.
- "✦ Suggest" on the Subject line and Preview text fields offers 3 options in the Voice.
- The Save section popover pre-fills a suggested name.
- In the chat, asking to change the brand ("make this rust colour our accent") produces a confirm card, "Update Brand kit" or "Just this email", and nothing changes in the Brand kit until it's confirmed.
- The Brand kit page gets "✦ Fill this in with the Assistant".

**Blocked by:** 03, 04, 05, 06

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 10 option B (Suggest), surface 9 (name suggestion), surface 8 option A+ (confirm card).

- [x] Suggest API: returns 3 Subject line or Preview text options in the Voice for the current design. It doesn't start a Turn or change anything.
- [x] "✦ Suggest" on both Style drawer fields and in the Export dialog shows the options. Picking one is an ordinary field edit.
- [x] The Save section popover pre-fills a suggested name (falls back to the Section label if the suggestion fails).
- [x] The AI can **propose** a Brand kit change. It's stored as a pending proposal on the Turn and shown as a confirm card in the reply (before → after). "Update Brand kit" applies it, "Just this email" applies the value to this design only, and ignoring it changes nothing.
- [x] "✦ Fill this in with the Assistant" on the Brand kit page opens a short chat-style flow that asks for logo, colours, fonts and Voice and saves what the user confirms.
- [x] Backend tests (AI faked): Suggest returns options and changes nothing, a proposal changes nothing until applied, "Update Brand kit" updates the kit, and "Just this email" changes only the design.
- [x] Frontend app tests: Suggest shows options and picking fills the field, the confirm card buttons send the right request, and the Save popover pre-fills the name.

## Comments

**Implemented (2026-12-12).**

- **Suggest:** `POST /projects/:projectId/suggestions` `{ field: "subjectLine" | "previewText" | "sectionName", sectionId? }` → `{ suggestions }` (3, or 1 name). One quick AI call with the Voice and the email's copy (or the one Section's); no Turn, nothing stored, usage not recorded. Fails with a readable 502. "✦ Suggest" sits beside the label of both Style drawer fields and both Export dialog fields; picking is an ordinary edit (the Subject line saves as typing does).
- **Save section name:** the popover starts with the Section's label, then takes the suggested name unless the user has typed; a failed suggestion keeps the label. The app-test fake answers Suggest with a 502 by default.
- **Brand kit proposals:** `propose_brand_kit_change` tool, parts `color` (name + hex), `font` (heading/body), `logo` (an uploaded image, never a Reference) and `tone`. Checked against the kit (`before` is the kit's value then), up to 3 per Turn, streamed as a `proposal` event and stored on the Turn (`proposals` on every Turn view). The prompt says never to change the kit, or the design in its place.
- **Confirming:** `POST /projects/:projectId/turns/:turnId/proposals/:proposalId/apply` `{ to: "brand-kit" | "this-email" }` → `{ proposal, brandKit, designChanged }`. Once only (409 after), refused while a Turn runs and on reverted Turns.
  - "Update Brand kit" updates the kit and, read from the mockup's "not just this email", swaps the old value for the new one in this email too. Other projects aren't touched.
  - "Just this email" does that swap only: a colour in any style plus the project's background and button colour, a font in font stacks plus the project font, the logo in image sources.
  - It's offered (`thisEmail`) only when this email used the old value when proposed, and not for a font the kit also uses for the other role (headings and body can't be told apart in the design), new colours, a first logo or tone. Colours match as 6/8-digit hex.
  - The card's buttons save pending edits first; a changed design reloads and recompiles, and clears the undo stack.
- **Fill this in with the Assistant:** a chat-style dialog on the Brand kit page: logo (upload), then colours, fonts and Voice from the user's own words via `POST /workspaces/:workspaceId/brand-kit/draft` `{ part: "colors" | "fonts" | "voice", answer }` → `{ draft }` (checked against the kit's rules, saves nothing). Each step can be skipped; "Save to Brand kit" saves it (colours merged by name).
- **Shared stream examples:** new `brand-kit-proposal` (placeholder `$proposal1`), and every Turn view gained `"proposals": []`.
- **Tests:** backend `test/assistant/helpers.test.ts` (18). App `tests/app/assistant-helpers.spec.ts` (7).
  - Backend full run: 289 passed. The legacy `test/user/*` Mocha files fail to load, as before.
  - Flaky, not caused here: `attachments.test.ts` "falls back to In email" failed once in a full run; `brand-kit.spec.ts` "sends each edit" and an attachments app test time out on a cold dev-server start. Each passed on rerun.
  - Not tested automatically: the real AI calls, the logo upload step of the fill flow.
