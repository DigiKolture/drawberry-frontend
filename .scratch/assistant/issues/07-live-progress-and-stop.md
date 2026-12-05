# 07: Live progress and Stop

**What to build:** While the Assistant works, the user sees where and how far along it is, and can stop it. The Section being written glows with "✦ Writing…". A status pill on the Canvas shows progress ("Adding the CTA · 3 of 5") with Stop, and the composer has the same Stop. Clicking the locked Canvas shows a short note explaining why. Stopping keeps whatever was already applied.

**Blocked by:** 06

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 6, the Mix.

- [x] The stream sends progress events (current step, step count, which Section is being worked on).
- [x] Stop endpoint: ends the running Turn. Changes already applied stay, and the status becomes stopped. Stopping a Turn that isn't running is a no-op with a clear response.
- [x] Canvas: the Section being written glows ("✦ Writing…"), with no heavy dimming. The status pill is centred at the top of the Canvas with a spinner, progress text and Stop.
- [x] The composer's send button becomes "■ Stop" during a Turn, and both Stops do the same thing.
- [x] Clicking the locked Canvas shows "Locked while the Assistant works. Press Stop to edit now." near the click and nudges the pill (no nudge with reduced motion).
- [x] After Stop, the Canvas unlocks and the stopped Turn shows its partial change list.
- [x] Shared stream examples gain a stopped Turn.
- [x] Backend tests: Stop keeps applied changes and marks the Turn stopped, and a new Turn can start right after.
- [x] Frontend app tests: the pill shows progress, both Stops send stop and unlock, and the locked-click note appears.

## Comments

- Done in backend and frontend on branch `feature/assistant`.
- **Progress** comes from a new `report_progress` tool. Its input is a label, the step, the step count and, optionally, the Section. The AI is told to use it for requests in several parts and to skip it for a single small change. If a change lands in a Section other than the one reported, the engine moves the progress there: the label stays, or is "Editing <Section name>" if nothing was reported yet. So the Section being changed glows even on a small edit. The pill shows "Working…" until the first progress arrives.
- **Stop** is `POST /projects/:projectId/turns/:turnId/stop`, and any Workspace member can call it. The UI offers Stop only to the person who sent the Turn.
  - It marks the Turn stopped in the database, aborts the model call in this process, and waits for the Turn to wind down (at most 5s).
  - A Turn running on another server sees the stopped mark before its next model call or change.
  - Nothing is applied after Stop.
  - A Turn that isn't running gets 200 with `stopped: false` and "That Turn had already ended."
- The frontend ends a stopped Turn as soon as Stop answers, even if the stream is still open. If that answer doesn't have the Turn's reply or changes yet (the Turn ran on another server), what streamed is shown instead.
- **Lock:** nothing on the Canvas takes the pointer during a Turn, so a click lands on the workspace and shows the note. This also fixes a gap left by ticket 06: `.editable` elements forced `pointer-events: auto !important`, so text stayed clickable while locked. During a teammate's Turn the note leaves out "Press Stop" and no pill shows.
- Shared stream examples: added `stopped`. In an `ai` script, `{ "stop": true }` means the user presses Stop there. `simple-edit` and `failed` each gained a progress event.
- Known gap: the tokens of a model call that Stop aborts aren't recorded, because the provider only reports usage when a call ends. So a stopped Turn undercounts.
