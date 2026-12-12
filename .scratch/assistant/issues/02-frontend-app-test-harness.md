# 02: Frontend test setup with a faked backend

**What to build:** A way to test the real Drawberry frontend in a browser without a backend, so every later ticket can prove its UI works. A second Playwright project (next to the golden Compile one) starts the dev server, signs in through a fake, and opens the real editor. Every backend call is answered by fake responses defined in the test. It can also replay a pre-written list of streamed events, for the Turn stream to come.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

- [ ] A separate Playwright project for app tests that starts the dev server itself. The existing golden project is unchanged and still runs on its own.
- [ ] Helpers to fake backend responses by route, including a signed-in user and a project with Sections.
- [ ] A helper that replays a list of Server-Sent Events as a fake streamed response.
- [ ] One quick test: open a faked project in the editor and see its Sections on the Canvas.
- [ ] A package script to run the app tests, and a short note in the test folder on how to write one.
- [ ] No real network calls escape during a run (an unexpected request fails the test).
