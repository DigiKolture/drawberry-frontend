# 07: Live progress and Stop

**What to build:** While the Assistant works, the user sees where and how far along it is, and can stop it. The Section being written glows with "✦ Writing…". A status pill on the Canvas shows progress ("Adding the CTA · 3 of 5") with Stop, and the composer has the same Stop. Clicking the locked Canvas shows a short note explaining why. Stopping keeps whatever was already applied.

**Blocked by:** 06

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 6, the Mix.

- [ ] The stream sends progress events (current step, step count, which Section is being worked on).
- [ ] Stop endpoint: ends the running Turn. Changes already applied stay, and the status becomes stopped. Stopping a Turn that isn't running is a no-op with a clear response.
- [ ] Canvas: the Section being written glows ("✦ Writing…"), with no heavy dimming. The status pill is centred at the top of the Canvas with a spinner, progress text and Stop.
- [ ] The composer's send button becomes "■ Stop" during a Turn, and both Stops do the same thing.
- [ ] Clicking the locked Canvas shows "Locked while the Assistant works. Press Stop to edit now." near the click and nudges the pill (no nudge with reduced motion).
- [ ] After Stop, the Canvas unlocks and the stopped Turn shows its partial change list.
- [ ] Shared stream examples gain a stopped Turn.
- [ ] Backend tests: Stop keeps applied changes and marks the Turn stopped, and a new Turn can start right after.
- [ ] Frontend app tests: the pill shows progress, both Stops send stop and unlock, and the locked-click note appears.
