# 03: Subject line field

**What to build:** Emails get a real Subject line. In the editor's Style drawer, a Subject line field sits next to the existing Preview text field, both with a character count. The Export dialog shows both prefilled and editable as a final check, and every Connector's Export uses the Subject line where it used to use the export title.

**Blocked by:** 02

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 10, options B + C.

- [ ] The project has a Subject line field that can be read and saved through the API, and is included in what Revert checkpoints capture later (it's part of the design snapshot).
- [ ] Style drawer: Subject line field above Preview text, each with a character count (Subject 60, Preview 90 as soft limits, shown as "33 / 60").
- [ ] The Export dialog shows Subject line and Preview text prefilled and editable. Edits there save to the project.
- [ ] Every Connector that sets a subject uses the Subject line, falling back to the export title only when the Subject line is empty.
- [ ] Backend tests (HTTP seam): saving and reading the Subject line, and an Export (connector network mocked as today) sending the Subject line as the subject.
- [ ] Frontend app tests: editing the Subject line in the Style drawer sends a save, and the Export dialog shows both fields prefilled.
