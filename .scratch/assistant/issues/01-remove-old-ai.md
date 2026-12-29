# 01: Remove the old AI prompt box

**What to build:** The old single-prompt AI feature disappears completely, so there's one clean starting point for the Assistant. Users no longer see a prompt box in the Connected apps panel. The backend no longer has the endpoint, the LLM service with its inline prompt, the OpenAI secret config or the `openai` dependency.

**Blocked by:** None (can start immediately)

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

- [x] The prompt form is gone from the Connected apps panel, and the panel still works and looks right without it.
- [x] The frontend store state, getter, mutation and action for the LLM prompt are removed, along with the client-side code that applied its changes.
- [x] The backend LLM endpoint, controller, validator, service method and LLM service are removed.
- [x] The OpenAI secret is no longer required at startup, and the config entry and `openai` dependency are removed.
- [x] Backend test (HTTP seam): the old endpoint returns 404.
- [x] Both apps build, lint cleanly (run the project's eslint --fix), and existing tests pass.

## Comments

- Done in frontend `eb26485` and backend `f904dee` (branch `feature/assistant`). Also removed the OpenAI secret from the backend deploy workflow and the now-unused `ActionToEditableTypeMap`. Seam test: `drawberry-backend/test/project/project-routes.test.ts`.
- The panel was not checked in a browser (no local backend or login). It was checked by reading the code: the list is `flex: 1`, so it fills the space the form used.
- Pre-existing failures, not caused by this ticket: the frontend `tests/unit/example.spec.ts` (missing `HelloWorld.vue`) and the 8 mocha-style backend `test/user/*` files.
