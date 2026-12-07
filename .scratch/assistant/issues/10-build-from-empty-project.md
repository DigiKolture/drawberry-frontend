# 10: Build an email from an empty project

**What to build:** The headline feature: "Generate a full email from a prompt". A new project opens with a big "What are we sending?" prompt on the Canvas, with starter chips, a "Using Brand kit…" line and "or start from components". On send, the prompt moves into the Assistant drawer and a full email builds live, using the Brand kit and Voice, with a Subject line and Preview text. If the prompt is too vague, the Assistant asks one short question first.

**Blocked by:** 04, 09

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 2, option B.

- [x] An empty project shows the centred prompt:
  - title and subtitle
  - a large composer with "Add images or a reference" (wired up in ticket 12)
  - starter chips (Welcome email, Product launch, Newsletter, Event invite)
  - "Using Brand kit [swatches] <Workspace> · change" (opens the Brand kit panel), or a nudge to set one up when it's empty
  - "or start from components" (opens Add component)
- [x] On send the prompt moves into the Assistant drawer, which stays open, and the build streams in.
- [x] The Assistant drawer opens automatically on empty projects.
- [x] The AI receives the Brand kit (logo, colours, fonts, Voice) as grounding when there is one, and builds a sensible neutral design when there isn't.
- [x] A first build sets Subject line, Preview text and mobile values.
- [x] A vague prompt gets one short clarifying question (the Turn ends with no changes), and the answer builds.
- [x] Shared stream examples gain a full build and a clarifying question.
- [x] Backend tests (AI faked): a build Turn on an empty project produces Sections plus Subject line and Preview text, a clarifying-question Turn changes nothing, and the Brand kit is included in what's sent to the provider.
- [x] Frontend app tests: the empty-project prompt shows and moves into the drawer on send, starter chips fill the composer, and "start from components" opens Add component.
- [x] Hand-run prompt set: add build prompts with expected properties ("has a CTA", "uses Brand kit colours", "Subject line under 60 characters").

## Comments

- Done in backend and frontend on branch `feature/assistant`.
- **Empty project** (`AssistantStartPrompt.vue`, inside the empty Canvas so Component items can still be dropped on it): title, subtitle, large composer, starter chips, the Brand kit line ("Using Brand kit [swatches] <Workspace> · change", or "No Brand kit yet… Set up Brand kit →"), and "or start from components".
  - Starter chips fill the composer with a full sentence and focus it. Nothing is sent.
  - "Add images or a reference" is drawn disabled until ticket 12.
  - The prompt shows only once the Conversation has loaded, while it has no Turns and nothing is running.
  - On send, the Assistant drawer opens and the message is its first Turn. The typed text stays on the Canvas until the Turn has started, so a failed save loses nothing.
- **Drawer auto-open (needs a decision):** the ticket says the drawer opens automatically on empty projects. The picked mockup (surface 2, option B) shows the drawer closed, and option A ("drawer opens by itself") was turned down. Built: a brand-new project opens on the Canvas prompt with the drawer closed. An empty project whose Conversation has started (its first prompt got a question back) opens on the Assistant drawer. Change `Canvas.vue` if the drawer should also open next to the Canvas prompt.
- **Workspace name:** `GET /workspaces/:id/brand-kit` now also returns `workspace: { name }`, for the Brand kit line.
- **Brand kit grounding** (`prompt.ts`): the system prompt gets the Workspace's kit part by part (logo, named colours, heading and body fonts with a fallback hint, Voice tone, do, don't and example), after the building blocks and before the design. With no kit, it's told to build a neutral design (white and light grey, near-black text, one accent, Helvetica/Arial, a text header). New build rules: a whole email from an empty design, Subject line under 60 characters, Preview text under 100, mobile values from the start, and progress before each Section.
- **Clarifying question:** new tool `ask_clarifying_question`. The question becomes the reply text. The Turn ends after that model call, with status done and no changes, and follow-up chips can offer likely answers.
  - It's rejected if the Turn has already changed the design, if it was already asked this Turn, or if the previous Turn (not reverted) asked one. That makes "one question" hold across Turns, not just in the prompt. Turns store `asked` for this.
  - Any design tool call after the question is rejected, so nothing lands.
  - It's offered on every Turn, not only on empty designs.
- **Shared stream examples:** `build` (empty project, Bean & Brew kit: written welcome Section with logo, library footer, Subject line, Preview text, follow-ups) and `clarifying-question`. Examples can now say `"project": "empty"` and carry a `"brandKit"`.
- **Fixes found on the way:**
  - The project style streamed with its subdocument `_id`/`id` (a set_project_style or set_preview_text would also store them as text). `loadDesign` now drops them.
  - `applyAssistantProject` now merges the streamed style over the Canvas's instead of replacing it, so a style missing parts doesn't break the Style drawer.
- **Hand-run prompt set:** `drawberry-backend/docs/assistant/prompt-set.md`. It has 6 build prompts, 3 vague ones and 2 unsupported ones. Properties checked include "has a CTA", "uses Brand kit colours", "Subject line under 60 characters", mobile values and the neutral no-kit design. Not run against the real model yet.
- **Not done:** no hand-off animation when the prompt moves into the drawer (the prompt just goes and the drawer opens). The prompt is 560px wide to fit the 600px email column (the mockup's was 620px).
- **Tests:** backend `test/assistant/build.test.ts` (7). App `tests/app/assistant-build.spec.ts` (7), which takes the app suite past the spec's "about 15–20".
  - One full backend run had "never gives the AI another Workspace's Brand kit" fail once. 18 more runs didn't reproduce it, and the failure output wasn't kept.
