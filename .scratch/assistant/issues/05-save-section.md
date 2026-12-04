# 05: Save section and ★ Saved

**What to build:** Any Section can be saved to the Workspace and reused in any project. "★ Save" in the Section toolbar opens a popover to name it and pick a Category. Saved items appear in the Add component drawer under "Your Workspace → ★ Saved", each showing who saved it, and can be dropped into a design like any Component item.

**Blocked by:** 02

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 9, option A, with "★ Saved" from option B.

- [ ] Component items gain an optional owning Workspace (none means the global Component library) and record who saved them. Owned ones are visible only to that Workspace.
- [ ] API: save a Section as a Saved component item (name, Category), list the active Workspace's items, rename and delete them.
- [ ] Section toolbar gets "★ Save". The popover has Name (prefilled with the Section's label for now; ticket 13 adds an Assistant suggestion), Category, Cancel and Save.
- [ ] The Add component drawer shows "Your Workspace → ★ Saved (N)" below the 7 library Categories, listing the Workspace's items with name and who saved them. Inserting one works like a library Component item.
- [ ] Saved items aren't changed by the "merge library updates into projects" step.
- [ ] Backend tests (HTTP seam): save, list, rename, delete, Workspace isolation (404 from another Workspace), and the global library not including Saved items.
- [ ] Frontend app tests: the Save popover sends the request, and ★ Saved lists the items and inserts one.
