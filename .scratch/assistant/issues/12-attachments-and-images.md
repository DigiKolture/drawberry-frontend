# 12: Attachments and images

**What to build:** The user can attach images to a message. Each shows a label that toggles "In email ⇄ Reference" in one click (prefilled with the Assistant's guess), with ✕ on hover to remove it. Asset images get placed in the email. References are only "in the style of" inspiration and can never be placed. When images are missing, the Assistant uses the Brand kit logo and fills gaps with stock photos, with any attribution the provider requires.

**Blocked by:** 04, 09

**Status:** ready-for-agent

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 4, option A2.

- [ ] The composer (drawer and the empty-project prompt) accepts image uploads through the existing upload path.
- [ ] Each thumbnail shows a role label that toggles "In email" ⇄ "Reference" on click, with ✕ on hover to remove it.
- [ ] Role guess: before sending, the backend gives a quick guess per image (a screenshot of a whole email or page → Reference, otherwise In email), and the label prefills with it. The user's choice always wins.
- [ ] Attachments and roles are stored on the Turn, and sent messages show the role labels.
- [ ] Images go to the provider as vision inputs, with their roles.
- [ ] Backend check: any change that would place a Reference image's URL in the design is rejected.
- [ ] Stock photos: a backend search (Unsplash or Pexels, keys server-side) is exposed to the AI as a tool. Placed stock images carry the attribution the provider requires.
- [ ] The Brand kit logo is used automatically where a logo belongs.
- [ ] Reference replies are worded "in the style of", never "clone" or "recreate".
- [ ] Backend tests (AI and stock faked): Asset images can be placed, Reference URLs are rejected, stock search returns attribution, and roles are stored on the Turn.
- [ ] Frontend app tests: the toggle flips and the role is sent, ✕ removes, and sent messages show labels.
