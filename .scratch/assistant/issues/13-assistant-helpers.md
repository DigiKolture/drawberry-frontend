# 13: Assistant helpers: Suggest and Brand kit proposals

**What to build:** Small ways the Assistant helps without changing anything until the user picks.
- "✦ Suggest" on the Subject line and Preview text fields offers 3 options in the Voice.
- The Save section popover pre-fills a suggested name.
- In the chat, asking to change the brand ("make this rust colour our accent") produces a confirm card, "Update Brand kit" or "Just this email", and nothing changes in the Brand kit until it's confirmed.
- The Brand kit page gets "✦ Fill this in with the Assistant".

**Blocked by:** 03, 04, 05, 06

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 10 option B (Suggest), surface 9 (name suggestion), surface 8 option A+ (confirm card).

- [ ] Suggest API: returns 3 Subject line or Preview text options in the Voice for the current design. It doesn't start a Turn or change anything.
- [ ] "✦ Suggest" on both Style drawer fields and in the Export dialog shows the options. Picking one is an ordinary field edit.
- [ ] The Save section popover pre-fills a suggested name (falls back to the Section label if the suggestion fails).
- [ ] The AI can **propose** a Brand kit change. It's stored as a pending proposal on the Turn and shown as a confirm card in the reply (before → after). "Update Brand kit" applies it, "Just this email" applies the value to this design only, and ignoring it changes nothing.
- [ ] "✦ Fill this in with the Assistant" on the Brand kit page opens a short chat-style flow that asks for logo, colours, fonts and Voice and saves what the user confirms.
- [ ] Backend tests (AI faked): Suggest returns options and changes nothing, a proposal changes nothing until applied, "Update Brand kit" updates the kit, and "Just this email" changes only the design.
- [ ] Frontend app tests: Suggest shows options and picking fills the field, the confirm card buttons send the right request, and the Save popover pre-fills the name.
