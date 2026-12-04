# 10: Build an email from an empty project

**What to build:** The headline feature: "Generate a full email from a prompt". A new project opens with a big "What are we sending?" prompt on the Canvas, with starter chips, a "Using Brand kit…" line and "or start from components". On send, the prompt moves into the Assistant drawer and a full email builds live, using the Brand kit and Voice, with a Subject line and Preview text. If the prompt is too vague, the Assistant asks one short question first.

**Blocked by:** 04, 09

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 2, option B.

- [ ] An empty project shows the centred prompt:
  - title and subtitle
  - a large composer with "Add images or a reference" (wired up in ticket 12)
  - starter chips (Welcome email, Product launch, Newsletter, Event invite)
  - "Using Brand kit [swatches] <Workspace> · change" (opens the Brand kit panel), or a nudge to set one up when it's empty
  - "or start from components" (opens Add component)
- [ ] On send the prompt moves into the Assistant drawer, which stays open, and the build streams in.
- [ ] The Assistant drawer opens automatically on empty projects.
- [ ] The AI receives the Brand kit (logo, colours, fonts, Voice) as grounding when there is one, and builds a sensible neutral design when there isn't.
- [ ] A first build sets Subject line, Preview text and mobile values.
- [ ] A vague prompt gets one short clarifying question (the Turn ends with no changes), and the answer builds.
- [ ] Shared stream examples gain a full build and a clarifying question.
- [ ] Backend tests (AI faked): a build Turn on an empty project produces Sections plus Subject line and Preview text, a clarifying-question Turn changes nothing, and the Brand kit is included in what's sent to the provider.
- [ ] Frontend app tests: the empty-project prompt shows and moves into the drawer on send, starter chips fill the composer, and "start from components" opens Add component.
- [ ] Hand-run prompt set: add build prompts with expected properties ("has a CTA", "uses Brand kit colours", "Subject line under 60 characters").
