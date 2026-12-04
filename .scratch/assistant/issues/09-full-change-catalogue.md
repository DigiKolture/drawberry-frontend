# 09: Every change type, plus Sections the Assistant writes

**What to build:** The Assistant can now restructure an email, not just restyle it. It inserts Sections from Component items or the Workspace's Saved component items, writes brand-new Sections when nothing fits, removes, moves and duplicates Sections and elements, sets attributes (links, image sources, alt text), project style, the Subject line and the Preview text. Sections it writes are edited like any other and compile to correct email HTML. When asked for something email can't do, it says so and offers the closest thing that works.

**Blocked by:** 03, 05, 06

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

- [ ] Sections no longer need a Component item behind them. Sections the Assistant writes have no library link, and the "merge library updates into projects" step skips them.
- [ ] Catalogue additions, each checked:
  - insert a Section from a Component item or Saved component item at a position
  - write a new Section (element tree in the existing element shape and allowed styles)
  - remove, move and duplicate Sections
  - set an attribute, duplicate an element, move an element
  - set a project style
  - set the Subject line and the Preview text
  - follow-up suggestions
- [ ] The AI is given the Component library and the Workspace's Saved component items as building blocks, and told to prefer them, writing a new Section only when nothing fits.
- [ ] Unsupported requests (video, forms, animation, non-email-safe fonts) get a plain explanation and an alternative, with no broken changes.
- [ ] Follow-up suggestions show as one-click chips under the reply, and clicking one sends it.
- [ ] The Canvas renders inserted and written Sections live as they stream in.
- [ ] Golden Compile tests gain fixtures of Assistant-written Sections (multi-column grid, image + text, button row, with mobile values) and they match the Canvas like library Sections do.
- [ ] Backend tests:
  - each new change type applies and reads back
  - invalid element shapes are rejected
  - written Sections are skipped by the library merge
  - Saved component items from another Workspace can't be inserted
- [ ] Frontend app tests: inserted and written Sections appear on the Canvas, and follow-up chips send.
