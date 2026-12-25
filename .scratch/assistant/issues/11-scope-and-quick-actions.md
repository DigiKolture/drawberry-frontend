# 11: Selection limits (Scope) and text Quick actions

**What to build:** The user controls what a Turn can touch. Whatever is selected on the Canvas (a Section, a text element, or a gap between Sections via "✦ Insert here") becomes a Scope chip in the composer, the placeholder follows it, and the backend refuses any change outside it. The Assistant may suggest outside changes in its reply but never makes them. Selected text also gets a floating Quick action bar (✦ Shorten · Longer · Tone ▾ · Translate ▾ · Ask…), each running a Turn limited to that text.

**Blocked by:** 09

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 3 option A, and surface 7 option A.

- [x] A Turn accepts a Scope: none, a Section, an element, or a gap (a position between Sections).
- [x] Backend enforcement:
  - Section Scope allows changes inside that Section only
  - element Scope allows that element only
  - gap Scope allows inserting Sections at that position only
  - anything else is rejected and reported to the AI
- [x] The composer shows the current selection as a Scope chip ("◎ Hero ✕"), and the placeholder follows it ("Change the hero…"). ✕ or clicking empty Canvas clears it.
- [x] Hovering between Sections shows a faint "✦ Insert here". Clicking it sets a gap Scope.
- [x] Sent messages show their Scope chip in the Conversation.
- [x] Selected text gets a floating bar: ✦ Shorten · Longer · Tone ▾ (Friendlier, More playful, More formal, Match my Voice) · Translate ▾ (common languages) · Ask…
  - Each action starts a Turn with a preset message and that text as the Scope.
  - "Ask…" opens the drawer with the Scope set.
- [x] Quick action Turns show as compact one-line entries in the Conversation, and can be reverted like any Turn.
- [x] Shared stream examples gain a scoped edit.
- [x] Backend tests: out-of-Scope changes are rejected for each Scope type, gap Scope only allows inserts, and Quick action presets run with element Scope.
- [x] Frontend app tests: selecting gives the right chip and placeholder, clearing works, the gap sets Scope, the Scope is sent with the message, and a Quick action sends a scoped Turn.

## Comments

- Done in backend and frontend on branch `feature/assistant`.
- **Backend** (`scope.ts`): a Turn takes `scope` (`section`/`element`/`gap`) and/or `quickAction`. The Scope is checked against the design at start (422 if it's gone) and stored on the Turn with a label ("Banner 2", "Title", "After Banner 2"). `ScopeGuard` checks every design tool call before it's applied; a rejected one goes back to the AI as "outside the Scope… suggest it in your reply instead".
  - Section Scope: element-level tools on that Section only.
  - Element Scope: set_text, set_style, set_attribute on that element and the links it holds (`children`: a button's link, an image's link). Duplicate and move are refused.
  - Gap Scope: insert/write at the gap. An insert with no position goes at the end of the gap, so several land in order. Sections the Turn added itself can be filled in, removed, moved or duplicated within the gap.
  - Project-level changes (style, Subject line, Preview text) are refused under any Scope.
  - The prompt names the Scope last, and says follow-ups go without it.
- **Quick actions:** the backend writes the message from the preset (shorten, longer, tone: friendlier/playful/formal/voice, translate: 15 languages, the same list on both sides). The client sends no message (422 if it does). A Quick action needs a text element (or one holding text) in Scope. The Turn records `quickAction`.
- **Frontend:**
  - The store's `scope` getter follows the Canvas selection, or the gap chosen with "✦ Insert here". The composer shows the chip and the placeholder follows it.
  - Selecting on the Canvas no longer switches the drawer to Layers while the Assistant is open.
  - Clicking the email's background beside the Sections now deselects, as clicking empty Canvas does.
  - Follow-up chips send without a Scope. After a gap Turn, the gap moves below the Sections it added.
  - The gap is a 120px target centred on each boundary (also above the first and below the last Section). Hovering a Section shows its gaps faintly, so Section edges and corners stay clickable.
  - Quick action bar: shown over a selected text while nothing runs. Quick actions run without opening the drawer; "Ask…" opens it and focuses the composer.
  - Quick action Turns show as one compact entry ("You · ✦ More playful [Body text]", changes, Revert).
- **Shared stream examples:** `scoped-edit` (an out-of-Scope project style is rejected and not streamed) and `quick-action`. Every Turn view now carries `scope` and `quickAction`.
- **Tests:** backend `test/assistant/scope.test.ts` (11). App `tests/app/assistant-scope.spec.ts` (6).
  - Backend full run: 256/256 twice. One earlier run had a single flake in "Revert preview… changes nothing" (404 reading the project), which didn't come back. The legacy `test/user/*` Mocha files fail to load, as before.
  - Not tested automatically: the gap moving below inserted Sections after a gap Turn.
