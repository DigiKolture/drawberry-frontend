# 04: Brand kit

**What to build:** A Workspace can save its brand: logo, named colours, heading and body fonts, and Voice (tone words, do rules, don't rules, example copy). Every part is optional. It lives on a new **Workspace settings** page with a Brand kit tab, and it's also editable without leaving the editor: a compact row in the Style drawer slides the same Brand kit editor over the Canvas, and the colour picker and font dropdown list brand items first with "＋ Add to Brand kit". The Assistant will read it in later tickets.

**Blocked by:** 02

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 8, option A+.

- [x] The Brand kit is stored on the Workspace (until roles-and-permissions lands, the user's current Company/Workspace record), with every field optional.
- [x] API to read and update the active Workspace's Brand kit. Partial updates work, and an empty kit is valid.
- [x] New Workspace settings page (route plus a side menu with a **Brand kit** tab), built so the Members page from roles-and-permissions can add its tab later. It's reachable from the user menu.
- [x] Brand kit editor:
  - logo upload (existing image upload)
  - colours with names (Primary, Text, Surface, Accent, Background, ＋ add more)
  - heading and body fonts, with a note that email-safe fallbacks are added automatically
  - Voice: tone-word chips, Do and Don't lists, example copy
- [x] Editor: the Style drawer shows a compact Brand kit row (colour dots, "Brand kit", "Edit ›"). It opens the same editor component as a panel over the Canvas, with ✕ to close and ⤢ to open the full page.
- [x] Colour picker: Brand kit colours shown first, plus "＋ Add <colour> to Brand kit". Font dropdown: Brand kit fonts first, plus "＋ Kit" on other fonts.
- [x] Every editing surface shows that changes apply to every project in the Workspace.
- [x] Compile adds email-safe fallbacks for Brand kit fonts.
- [x] Backend tests (HTTP seam): read, update, partial update, an empty kit, and 404 for a non-member.
- [x] Frontend app tests: editing on the settings page sends the update, the in-editor panel opens and saves, and "＋ Add to Brand kit" from the colour picker sends the update.
