# 01: Remove the old AI prompt box

**What to build:** The old single-prompt AI feature disappears completely, so there's one clean starting point for the Assistant. Users no longer see a prompt box in the Connected apps panel. The backend no longer has the endpoint, the LLM service with its inline prompt, the OpenAI secret config or the `openai` dependency.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

- [ ] The prompt form is gone from the Connected apps panel, and the panel still works and looks right without it.
- [ ] The frontend store state, getter, mutation and action for the LLM prompt are removed, along with the client-side code that applied its changes.
- [ ] The backend LLM endpoint, controller, validator, service method and LLM service are removed.
- [ ] The OpenAI secret is no longer required at startup, and the config entry and `openai` dependency are removed.
- [ ] Backend test (HTTP seam): the old endpoint returns 404.
- [ ] Both apps build, lint cleanly (run the project's eslint --fix), and existing tests pass.
