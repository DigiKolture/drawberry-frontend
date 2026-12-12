# 11: Selection limits (Scope) and text Quick actions

**What to build:** The user controls what a Turn can touch. Whatever is selected on the Canvas (a Section, a text element, or a gap between Sections via "✦ Insert here") becomes a Scope chip in the composer, the placeholder follows it, and the backend refuses any change outside it. The Assistant may suggest outside changes in its reply but never makes them. Selected text also gets a floating Quick action bar (✦ Shorten · Longer · Tone ▾ · Translate ▾ · Ask…), each running a Turn limited to that text.

**Blocked by:** 09

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 3 option A, and surface 7 option A.

- [ ] A Turn accepts a Scope: none, a Section, an element, or a gap (a position between Sections).
- [ ] Backend enforcement:
  - Section Scope allows changes inside that Section only
  - element Scope allows that element only
  - gap Scope allows inserting Sections at that position only
  - anything else is rejected and reported to the AI
- [ ] The composer shows the current selection as a Scope chip ("◎ Hero ✕"), and the placeholder follows it ("Change the hero…"). ✕ or clicking empty Canvas clears it.
- [ ] Hovering between Sections shows a faint "✦ Insert here". Clicking it sets a gap Scope.
- [ ] Sent messages show their Scope chip in the Conversation.
- [ ] Selected text gets a floating bar: ✦ Shorten · Longer · Tone ▾ (Friendlier, More playful, More formal, Match my Voice) · Translate ▾ (common languages) · Ask…
  - Each action starts a Turn with a preset message and that text as the Scope.
  - "Ask…" opens the drawer with the Scope set.
- [ ] Quick action Turns show as compact one-line entries in the Conversation, and can be reverted like any Turn.
- [ ] Shared stream examples gain a scoped edit.
- [ ] Backend tests: out-of-Scope changes are rejected for each Scope type, gap Scope only allows inserts, and Quick action presets run with element Scope.
- [ ] Frontend app tests: selecting gives the right chip and placeholder, clearing works, the gap sets Scope, the Scope is sent with the message, and a Quick action sends a scoped Turn.
