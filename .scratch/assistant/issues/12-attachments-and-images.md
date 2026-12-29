# 12: Attachments and images

**What to build:** The user can attach images to a message. Each shows a label that toggles "In email ⇄ Reference" in one click (prefilled with the Assistant's guess), with ✕ on hover to remove it. Asset images get placed in the email. References are only "in the style of" inspiration and can never be placed. When images are missing, the Assistant uses the Brand kit logo and fills gaps with stock photos, with any attribution the provider requires.

**Blocked by:** 04, 09

**Status:** done

Spec: `.scratch/assistant/spec.md`. UI mockups: `.scratch/assistant/ui/index.html` (the `assistant-ui-mockups` launch entry; build the option marked **Picked**). Terms: `CONTEXT.md`.

UI: surface 4, option A2.

- [x] The composer (drawer and the empty-project prompt) accepts image uploads through the existing upload path.
- [x] Each thumbnail shows a role label that toggles "In email" ⇄ "Reference" on click, with ✕ on hover to remove it.
- [x] Role guess: before sending, the backend gives a quick guess per image (a screenshot of a whole email or page → Reference, otherwise In email), and the label prefills with it. The user's choice always wins.
- [x] Attachments and roles are stored on the Turn, and sent messages show the role labels.
- [x] Images go to the provider as vision inputs, with their roles.
- [x] Backend check: any change that would place a Reference image's URL in the design is rejected.
- [x] Stock photos: a backend search (Unsplash or Pexels, keys server-side) is exposed to the AI as a tool. Placed stock images carry the attribution the provider requires.
- [x] The Brand kit logo is used automatically where a logo belongs.
- [x] Reference replies are worded "in the style of", never "clone" or "recreate".
- [x] Backend tests (AI and stock faked): Asset images can be placed, Reference URLs are rejected, stock search returns attribution, and roles are stored on the Turn.
- [x] Frontend app tests: the toggle flips and the role is sent, ✕ removes, and sent messages show labels.

## Comments

**Implemented (2026-12-12).**

- **Turn:** stores `attachments` (`{ url, role: "asset" | "reference" }`, up to 6). Every Turn view carries them; the shared stream examples gained `"attachments": []`. Attachments must be the editor's own Cloudinary uploads (422 otherwise), and a Quick action takes none.
- **Vision:** the Turn's images go to the AI with its message, each after a line naming its role. An Asset's URL is given to place; a Reference's isn't. Earlier Turns' attachments are recalled as text (Asset URLs, "a Reference"), not resent as images.
- **Reference check:** any change whose input names a Reference image is rejected (`set_attribute`, `write_section`, project `backgroundImage`, anything). A Cloudinary image matches across transforms (`/w_600,c_fill/`). References stay blocked in later Turns; attaching the same image again as an Asset makes it placeable from then on (latest choice wins).
- **Role guess:** `POST /projects/:projectId/attachments/roles` `{ urls }` → `{ roles: [{ url, role }] }`. One AI call per batch, low effort, through the provider interface; falls back to Asset. Changes nothing. Token usage isn't recorded (it isn't a Turn).
- **Stock photos:** `search_stock_photos` tool, Unsplash behind a `stockPhotos` provider seam (`UNSPLASH_ACCESS_KEY`, added to `.env.example`; without it the AI is told search is unavailable). A change that places found photos carries `attributions` (photographer, links with referral, "Photo by … on Unsplash"), stored on the Turn's change, shown in the drawer's change list, and each photo's Unsplash download endpoint is pinged once. Credits are shown in the app, not written into the email.
- **Brand kit logo:** `insert_section` puts the logo in every `<img>` whose id names a logo (the library's `*_logoImage`). Written Sections follow the prompt.
- **"In the style of":** prompt rule only.
- **Frontend:** 📎 Attach in the drawer and the empty-project prompt, plus paste and drop. Images upload via `/utils/upload/image` (folder `assistant`), then one role guess per batch prefills the labels; flipping wins over a late guess. Send waits for uploads and for guesses the user hasn't overridden. Sent messages show the labels; stock credits link out in the change list.
- **Tests:** backend `test/assistant/attachments.test.ts` (14). App `tests/app/assistant-attachments.spec.ts` (4).
  - Backend full run: 270/270. The legacy `test/user/*` Mocha files fail to load, as before.
  - Not tested automatically: the real Unsplash and Anthropic calls, paste and drop.

