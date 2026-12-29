# 09: Every change type, plus Sections the Assistant writes

**What to build:** The Assistant can now restructure an email, not just restyle it. It inserts Sections from Component items or the Workspace's Saved component items, writes brand-new Sections when nothing fits, removes, moves and duplicates Sections and elements, sets attributes (links, image sources, alt text), project style, the Subject line and the Preview text. Sections it writes are edited like any other and compile to correct email HTML. When asked for something email can't do, it says so and offers the closest thing that works.

**Blocked by:** 03, 05, 06

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

- [x] Sections no longer need a Component item behind them. Sections the Assistant writes have no library link, and the "merge library updates into projects" step skips them.
- [x] Catalogue additions, each checked:
  - insert a Section from a Component item or Saved component item at a position
  - write a new Section (element tree in the existing element shape and allowed styles)
  - remove, move and duplicate Sections
  - set an attribute, duplicate an element, move an element
  - set a project style
  - set the Subject line and the Preview text
  - follow-up suggestions
- [x] The AI is given the Component library and the Workspace's Saved component items as building blocks, and told to prefer them, writing a new Section only when nothing fits.
- [x] Unsupported requests (video, forms, animation, non-email-safe fonts) get a plain explanation and an alternative, with no broken changes.
- [x] Follow-up suggestions show as one-click chips under the reply, and clicking one sends it.
- [x] The Canvas renders inserted and written Sections live as they stream in.
- [x] Golden Compile tests gain fixtures of Assistant-written Sections (multi-column grid, image + text, button row, with mobile values) and they match the Canvas like library Sections do.
- [x] Backend tests:
  - each new change type applies and reads back
  - invalid element shapes are rejected
  - written Sections are skipped by the library merge
  - Saved component items from another Workspace can't be inserted
- [x] Frontend app tests: inserted and written Sections appear on the Canvas, and follow-up chips send.

## Comments

- Done in backend and frontend on branch `feature/assistant`.
- **Catalogue** (`changes.ts`): insert_section, write_section, remove_section, move_section, duplicate_section, set_attribute (href on `<a>`; src, https only, and alt on `<img>`), duplicate_element, move_element, set_project_style (layout, backgroundColor, fontFamily, buttonColor, backgroundImage), set_subject_line and set_preview_text. Follow-ups already existed as `suggest_follow_ups`.
  - Project font and layout do what the style panel does: the font goes on every element that has a font-family, and the layout sets the corners and shadow of each Section's outer box. The panel's font change also resets the weight to 400; the Assistant's doesn't.
  - duplicate_element copies the element and everything inside it in the template, with `_dup_<suffix>` ids, the same way the Canvas does it. Asking to copy a button's link copies the whole button. move_element only moves an element among siblings in the same box.
  - Each tool result for an insert, write or duplicate tells the AI the new ids and elements, so it can fill them in.
- **Written Sections** (`section-writer.ts`): the AI describes a tree of box, text, image (optionally linked), button and divider nodes. It becomes a template plus elements shaped like library ones (wrapperId, blockId, parent, children, `block` attribute, `<button>Link` ids).
  - Kinds, styles, values, URLs, depth (5) and size (80 nodes) are all checked. Font stacks must end in a generic family; that check also applies to set_style.
  - Defaults are explicit (Helvetica stack, 16/24 text, white background, padding with a mobile value).
  - ADR-0008 is amended: a written box keeps its layout in the element model (flex-direction, align-items, justify-content, gap, width, a per-breakpoint `flex` share). set_style can change these on written boxes.
- **Schema:** `ProjectComponent.componentItem` is now optional, and there's a new `name` for written Sections. The editor's save sends `componentItemId: null` plus the name, and duplicating a project keeps the name. The library merge skips Sections without a Component item.
  - Pre-existing gap fixed on the way: the save validator required `componentItemHistoryId`, which Saved component items (null) failed.
- **Building blocks:** the prompt lists the Workspace's Saved component items first, then the library: id, name, Category, a few texts and an image count. Another Workspace's saved items are neither listed nor insertable.
- **Stream:** the `change` event now also carries `sections` (as the project reads back), `order`, `style` and `subjectLine`. Element-level events are unchanged.
  - The Canvas applies all of them live. Section-level and project-style Turns reload the whole design afterwards, including style and Subject line.
  - New shared example: `add-sections`. New placeholders: `$projectId`, `$componentItemId`, `$newSectionN` and `$writtenPrefix`.
- **Follow-up chips:** they show beside Revert on the latest finished reply (done or stopped), and not during a preview. Clicking one sends it without touching the composer draft.
- **Golden:** `tests/golden/fixtures/assistant-sections.json` (product grid, image and text, button row, with mobile values) is generated by the backend writer. `UPDATE_WRITTEN_SECTIONS=1` regenerates it, and the backend test fails if it drifts. The stock fidelity spec runs over both fixture files.
- **Compile fixes found by the new fixtures:**
  - Text with a `<br>` (any newline, including set_text's since 06) was dropped from the email. Measure now reads `<br>` as a line break, and emit writes it back.
  - A gap of 4px or less that was the same on desktop and mobile was hidden on mobile.
- **Canvas fix:** the font loader crashed on fonts that aren't Google fonts (Helvetica). It now skips them.
- **Not tested:** that an unsupported request gets an explanation. That relies on the prompt; the backend rejects broken shapes (video nodes, bad URLs, unsafe fonts). Needs the hand-run prompt set.
