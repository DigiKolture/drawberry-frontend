# Context / Glossary

The shared domain language for Drawberry. This is a glossary only — no implementation
details, no specs. When a term here conflicts with how code or conversation uses a word,
the conflict gets resolved here.

## Workspaces & Access

- **Workspace** — the shared space a team collaborates in. People invited into a
  Workspace can see and work on all of its projects. The unit of collaboration.

- **Company** *(retired)* — the original name for a Workspace. Retired because it fits
  badly for freelancers and individuals. All `company` code is being renamed to
  `workspace`. Do not introduce "Company" in new code.

## Connectors & Export

- **Connector** — an external service Drawberry can push an email design to
  (e.g. Mailchimp, SendGrid, Gmail). The provider/integration itself, as a *type*.
  This is the canonical term across the whole codebase.

- **ESP** *(retired)* — "Email Service Provider", the original name for a Connector.
  Deliberately retired: it's too narrow (Gmail isn't an ESP, and connectors needn't be
  email-specific at all). All `esp` code — the module, `/esp` routes, `ESPConstant`,
  store, components — is being renamed to `connector(s)`. Do not introduce "ESP" in new code.

- **Connection** — a specific user's/company's *authorised link* to one Connector.
  One user may have many Connections (one per Connector they've linked). Holds that
  user's credentials for that Connector.

- **Auth kind** — how a Connection is established. Two kinds:
  - **OAuth** — redirect the user to the provider, provider redirects back with a code
    Drawberry exchanges for tokens. Uses **Drawberry's own app credentials**
    (client id/secret in env). Existing: Google, Mailchimp, HubSpot.
  - **API key** — the user pastes **their own** credential(s) into a form
    (one or more fields, provider-specific, e.g. SendGrid = API key;
    Mailjet = key + secret; Customer.io = key + site id). Drawberry validates and stores them.
    The majority of the 24 target providers are this kind.

- **Credentials** — the secret(s) that authorise a Connection. For OAuth, tokens Drawberry
  obtained; for API-key, the value(s) the user supplied. Stored per Connection.

- **Export** — pushing a project's rendered email HTML into a connected provider.
  Canonically **non-sending**: Export creates a reusable template or draft in the user's
  account (Mailchimp/SendGrid/Postmark template, Gmail draft) and never sends the email
  itself — the user sends it from inside their provider. (This is a behaviour change for
  Gmail, which currently drafts *and* sends.)

- **Connected apps** — the user-facing label (in the UI) for a user's Connections.

## Canvas & Compilation

- **Canvas** — the editor surface where a user builds an email design as a flexbox
  layout. It is the **source of truth** for how a design looks: a compiled email is
  judged correct by whether it matches the Canvas.

- **Compile** — turning a design into finished, email-ready HTML: measure the Canvas,
  emit table-based layout that reproduces it, and wrap it in Chrome. Produces the
  **Compiled email HTML**.

- **Measurement** — reading the *actual rendered geometry* of the Canvas in a browser
  (element positions, sizes, alignment, wrapping) so the compiled tables reproduce what
  the Canvas shows, rather than inferring layout from style rules. "We measure it" is the
  canonical opposite of "we guess it from CSS."

- **Compiled email HTML** — the finished, table-based email produced by a Compile. It is
  what gets stored on the project and what **Export**, download, and email preview serve.
  There is one canonical producer of it (the Canvas side), never two.

- **Source hash** — a hash of a design's inputs, stored alongside the Compiled email HTML,
  used to tell whether that HTML is current. A mismatch means "stale — needs recompiling"
  rather than serving out-of-date HTML.

- **Chrome** — the email's outer shell around the compiled content: the container/wrapper
  tables, Outlook (MSO) conditionals, and the `<head>` (fonts, color-scheme metas). The
  parts of the email that are structure/boilerplate rather than the user's design.

- **Force light** — the exported email's stance toward dark mode: it declares itself
  light-only and reasserts its own colors, so clients leave the design's colors alone
  instead of recoloring them. Not a dark *theme* — the deliberate absence of one.

- **Layout container** — an element on the Canvas that arranges its child elements along
  one direction, with spacing and alignment between them. Not every element is one: text,
  images and links never are.

- **Container settings** — how a Layout container arranges its children: direction, gap,
  alignment and distribution. Set per breakpoint, so desktop and mobile can differ.

- **Child settings** — how a single child behaves inside its Layout container: whether it
  grows, how it is sized, and its own alignment. In the panel, its width is one **Width**
  field: under Gap in Flex layout when the child is a Layout container itself, otherwise in
  its own Width group.

- **Width** (Fill / Fit / Fixed) — a Layout container child's width, set per breakpoint.
  **Fill** stretches into the space left in a row (Fill siblings share it equally), or
  across a column. **Fit** is as wide as its content (Figma's "Hug"). **Fixed** is a set
  width in px that still gives way on a screen too narrow for it. A size written in the
  component that is none of these shows as **Custom** until one is picked.

## Designs & Components

- **Section** — one horizontal block inside a project's design. A design is an ordered
  stack of Sections. A Section starts as a copy of a Component item, whoever adds it: the
  Assistant adapts Component items too, and never writes a Section from scratch. *(code: `ProjectComponent`)*

- **Component item** — a reusable design for one Section, kept in a library. Dropping a
  Component item into a project creates a Section. *(code: `ComponentItem`)*

- **Component library** — the global catalogue of Component items, curated by admins and
  the same for every user.

- **Saved component items** — Component items a Workspace saved for itself (via "Save
  section"). Same kind of thing as library entries, but owned and shared by one
  Workspace. A Section only becomes one when a user deliberately saves it — never
  automatically.

- **Layers** — the Canvas sidebar panel that shows each Section as a tree, nested the
  way the Canvas nests it. A row's icon says what it is (text, image, button, or a
  container laid out as a row, column or wrap). Elements grouped into a parent (a
  button's text and icon) are not rows of their own; the parent row says what it holds.

- **Category** — a grouping of Component items (Headers, Banners, CTA, Footers…).
  *(code: `Component`)* Avoid bare "Component" in conversation: it is ambiguous between
  Category, Component item and Section. Renaming the code is deferred.

- **Library sync** — making a Component library match its source files: new Component
  items are added, changed ones get a new version, and ones no longer in the files are
  deleted. Sections already made from a deleted Component item keep their own copy.
  _Avoid_: seed (for this ongoing update)

- **Library reset** — a Library sync of the dev site's Component library from the files on
  the `dev` branch, undoing any sync made from another branch.

- **Subject line** — the email's subject, stored on the project and used by Export.
  Distinct from the project's name or the export title.

- **Preview text** — the short line inbox apps show after the Subject line. Stored on the
  project.

## Brand

- **Brand kit** — a Workspace's saved brand: logo, colors, fonts, and Voice. Shared by
  every project in the Workspace. Every part is optional; an empty or partial Brand kit is
  normal, and nothing requires one.

- **Voice** — the part of a Brand kit that describes how the brand *writes*: a few tone
  words, do/don't rules, and optional example copy. Used whenever the Assistant writes
  copy. Distinct from the visual brand (how it *looks*).

## Assistant

- **Assistant** — Drawberry's AI collaborator that builds and edits a project's design
  through conversation. There is one Assistant, not separate "generator" and "editor"
  tools: on an empty design it builds, on an existing design it edits. Avoid: "LLM",
  "AI prompt", "copilot".

- **Conversation** — a project's running chat history with the Assistant. One per
  project, kept permanently and shared by everyone in the Workspace (each message shows
  who sent it). It carries the original brief forward, so later edits ("make the hero
  punchier") are understood in light of what the email is for. Only one Turn runs on a
  project at a time.

- **Turn** — one user message in a Conversation plus the Assistant's reply to it. The
  Assistant's changes land on the Canvas live, with no accept step; a Turn's changes are
  undone together as one step, and each Turn can be **Reverted**. While a Turn runs the
  Canvas is locked; **Stop** ends the Turn early, keeping whatever it already changed.

- **Revert** — restoring the design to exactly how it was before a given Turn. Everything
  after that point — later Turns *and* the user's own manual edits — is discarded, and the
  user is warned what will be lost. Not a selective undo of one Turn's changes.

- **Scope** — what a Turn is allowed to change. With nothing selected, the whole design.
  With a Section, an element, or a gap between Sections selected, only that (a gap means
  "insert here"). Scope is a hard limit, not a hint: the Assistant may *suggest* changes
  outside it but never makes them.

- **Attachment** — a file the user adds to a Turn. An attached image has one of two roles:
  - **Asset** — an image to *place in* the email (a product photo, a logo).
  - **Reference** — an image of a design to take *inspiration* from (style, layout, mood).
    It never appears in the email. The Assistant works "in the style of" a Reference; it
    never promises to clone or recreate it.
  The Assistant guesses each image's role and shows it; the user can flip it.

- **Quick action** — a one-click shortcut on selected text (e.g. Shorten, Change tone,
  Translate) that runs an ordinary Turn with that text as its Scope. Not a separate AI
  tool: it shows in the Conversation, can be Reverted, and follows the Voice.
