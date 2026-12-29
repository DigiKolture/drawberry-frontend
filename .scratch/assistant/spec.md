# Spec: The Assistant (build and edit emails by conversation)

Status: ready-for-agent

## Problem Statement

Building an email in Drawberry means picking Component items from the Component library
one at a time, then editing every text, image, colour and spacing value by hand. There's
no way to say "welcome email for new coffee subscribers, warm and a bit playful" and get a
real first version, and no way to say "make the hero punchier" and have it done.

Every competitor that leads on AI now does this. Postcards, RGE Studio and Flodesk build a
full email from a prompt and keep editing it through chat, and all six competitors offer
AI copywriting on selected text. Drawberry has 0 of the 12 AI features on the gap sheet.
The only AI it has is a hidden single-prompt box in the Connected apps panel, which isn't
a real feature.

Three more gaps sit next to this one. Drawberry doesn't know anything about the user's
brand, so anything generated would look and sound generic. A good Section can't be saved
and reused. Emails have no real subject line: Export uses the project's title instead.

## Solution

Drawberry gets an **Assistant**: one AI collaborator per project that builds an email when
the design is empty and edits it when it isn't, all in one **Conversation**.

- **Starting:** a new project opens with a big prompt on the Canvas ("What are we
  sending?"). On send, the prompt moves into the Assistant drawer and the email builds
  live on the Canvas. If the prompt is too vague to build from, the Assistant asks one
  short question first.
- **Editing:** the Assistant drawer (first icon in the left bar) holds the Conversation.
  Changes land straight on the Canvas, with no accept step. Each reply shows "N changes ▸"
  (opens the list) and **Revert**.
- **Scope:** selecting a Section, a text element or a gap between Sections limits the
  next Turn to it, shown as a chip in the composer. With nothing selected, the Turn can
  change the whole design.
- **Building blocks:** the Assistant builds only from Component items, and adapts them (hides,
  duplicates, rearranges, restyles). It never writes a Section from scratch (ADR-0009, changed
  2026-12-29; the written-Section stories below no longer apply).
- **Brand:** it follows the Workspace's **Brand kit** (logo, colours, fonts, Voice) when
  there is one, and works fine without.
- **Images:** it uses the user's own images first (the Brand kit logo and Asset
  attachments), then fills gaps with stock photos. Attached screenshots of other designs
  are **References**, used only as "in the style of" inspiration.
- **Quick actions:** a floating bar on selected text (Shorten, Longer, Tone, Translate,
  Ask…) runs ordinary Turns.
- **Subject line and Preview text:** a new Subject line field on the project. The
  Assistant writes it along with the Preview text, and Export uses it.
- **Save section:** any Section can be saved to the Workspace and reused from "★ Saved" in
  Add component.

The Conversation is saved and shared with the Workspace. Only one Turn runs per project
at a time, and the Canvas is locked while it does (Stop ends it early). Revert shows a
preview first, then restores the design exactly as it was before that Turn.

The old single-prompt AI box is removed first, as its own cleanup.

## User Stories

### Starting a new email

1. As a user creating a project, I want a big "What are we sending?" prompt on the empty Canvas, so that the obvious first step is describing my email.
2. As a user on an empty project, I want starter suggestions (Welcome email, Product launch, Newsletter, Event invite), so that I know what kind of thing to type.
3. As a user on an empty project, I want to see which Brand kit will be used before I start, so that I know the result will look like my brand.
4. As a user on an empty project, I want an "or start from components" link, so that I can still build by hand without using AI.
5. As a user, I want the prompt to move into the Assistant drawer when I send it, so that the conversation carries on in one place.
6. As a user with a clear prompt, I want the Assistant to start building straight away, so that I see an email on the Canvas within about a minute.
7. As a user with a vague prompt ("make an email"), I want the Assistant to ask one short question before building, so that it doesn't build something useless.
8. As a user, I want the first build to include a Subject line and Preview text, so that the email is ready to export.
9. As a user, I want attachments in my first prompt (product photos, a screenshot I like), so that the first version uses my images and style.

### The Assistant drawer and Conversation

10. As a user, I want the Assistant as the first icon in the editor's left bar, so that it's easy to find.
11. As a user, I want the Assistant drawer to open by itself once I've sent my first prompt (or when I come back to an empty project whose Conversation has started), so that I don't have to look for it.
12. As a user, I want each Assistant reply kept short with a folded "N changes ▸" list, so that a long Conversation stays easy to scan.
13. As a user, I want to open "N changes" to see exactly what that reply changed, so that I can trust changes that landed without my approval.
14. As a user, I want every message to show who sent it, so that I know which teammate asked for what.
15. As a Workspace member, I want to see the full Conversation when I open a project a teammate worked on, so that I know the brief and history.
16. As a Workspace member, I want to continue a teammate's Conversation, so that the Assistant still knows what the email is for.
17. As a user, I want the Conversation kept after a reload, so that the brief and Revert points are never lost.
18. As a user, I want the Assistant to suggest follow-ups as one-click chips ("Yes, do the CTA"), so that common next steps are fast.
19. As a user, I want later edits ("make the hero punchier") understood in light of the original brief, so that I don't have to repeat what the email is for.
20. As a user in another Workspace, I must not be able to see or continue this Conversation, so that one team's work never leaks to another.

### Changes landing live

21. As a user, I want the Assistant's changes to appear on the Canvas as they happen, so that I can watch the email take shape.
22. As a user, I want the Section being written to glow ("✦ Writing…"), so that I can see where the Assistant is working.
23. As a user, I want a status pill on the Canvas ("Adding the CTA · 3 of 5") during a build, so that I know how far along it is.
24. As a user, I want the Canvas locked while a Turn runs, so that my edits and the Assistant's never collide.
25. As a user clicking the locked Canvas, I want a short note explaining why ("Locked while the Assistant works. Press Stop to edit now."), so that I'm not confused.
26. As a user, I want Stop on the Canvas pill and in the chat, so that I can end a Turn from wherever I'm looking.
27. As a user who pressed Stop, I want to keep whatever was already applied, so that I don't lose the useful part of a long build.
28. As a user, I want a Turn that was stopped to still be revertable as one step, so that stopping is never a trap.
29. As a teammate opening a project while someone else's Turn runs, I want to see "Alice is using the Assistant…" and be unable to start another Turn, so that two Turns never fight over one design.
30. As a user, I want my unsaved manual edits saved before a Turn starts, so that the Assistant works on what I actually see.
31. As a user, I want the compiled email to be up to date after a Turn ends, so that preview, download and Export show the Assistant's changes.
32. As a user, I want a failed Turn (AI error, timeout) to leave the design exactly as it was before the Turn, or as far as it got with the failure explained, so that a failure never leaves a broken half-state without explanation.

### Scope

33. As a user, I want whatever I select on the Canvas to become a Scope chip in the composer, so that "make this more playful" applies to what I selected.
34. As a user, I want the composer placeholder to change with the Scope ("Change the hero…"), so that I can see what my next message will affect.
35. As a user, I want to clear the Scope with ✕ or by clicking empty Canvas, so that I can go back to asking about the whole email.
36. As a user, I want hovering between Sections to show "✦ Insert here", so that I can ask for a new Section in a specific place.
37. As a user, I want a Turn with a Section in Scope to change only that Section, so that the rest of my email stays exactly as it was.
38. As a user, I want a Turn with a text element in Scope to change only that element, so that small requests stay small.
39. As a user, I want a Turn with a gap in Scope to only insert Sections at that point, so that "add a testimonial here" never rewrites the rest.
40. As a user, I want the Assistant to suggest (not make) changes outside the Scope ("Want the same energy in the CTA?"), so that I stay in control.

### Building blocks: Sections and Component items

41. As a user, I want the Assistant to use Component items from the Component library where they fit, so that results are built from tested, email-safe designs.
42. As a user, I want the Assistant to write a new Section when no Component item fits ("a 3-column product grid"), so that I'm not limited to the library.
43. As a user, I want Sections the Assistant writes to be editable exactly like any other Section, so that I can fine-tune by hand.
44. As a user, I want Sections the Assistant writes to compile to correct email HTML like any other, so that they work in every inbox Drawberry supports.
45. As a user, I want the Assistant to use my Workspace's Saved component items when they fit, so that my team's approved blocks get reused.
46. As a user, I want Sections the Assistant writes to stay in my project, so that nothing is added to the global Component library.
47. As a user, I want the Assistant to only use styles the editor supports, so that everything it makes can be edited in the style panel.

### Mobile

48. As a user, I want Assistant changes to update desktop and mobile together (mobile scaled sensibly), so that the email never looks broken on phones.
49. As a user, I want "smaller on mobile" to change only the mobile values, so that I can tune phones separately.
50. As a user, I want a first build to set proper mobile values from the start, so that I don't have to fix mobile afterwards.

### Revert and undo

51. As a user, I want Revert on every Assistant reply, so that I can go back to how the email looked before it.
52. As a user, I want clicking Revert to first show a read-only preview of the email as it would be, so that I can see what I'm going back to.
53. As a user previewing a Revert, I want a banner saying what will be lost ("drops 1 Assistant change and 2 of your edits") with Cancel and Revert, so that I never lose work by accident.
54. As a user previewing a Revert, I want the replies that would be lost to fade out in the chat, so that I can see which Turns go.
55. As a user, I want Cancel to leave everything exactly as it was, so that previewing is always safe.
56. As a user, I want a confirmed Revert to restore the design, Subject line and Preview text exactly as they were before that Turn, so that the result is predictable.
57. As a user, I want reverted Turns to stay visible but marked as reverted in the Conversation, so that the history stays honest.
58. As a user, I want Cmd+Z right after a Turn to undo that whole Turn in one step, so that undo feels like everywhere else.
59. As a teammate, I want to Revert a Turn someone else ran (if I can edit the project), so that the shared Conversation is truly shared.
60. As a user, I want Revert to work after a reload or on another device, so that checkpoints are never lost.

### Attachments

61. As a user, I want to attach images in the composer, so that the Assistant can use my product photos.
62. As a user, I want each attached image labelled "In email" or "Reference" by the Assistant's guess, so that I can see how it'll be used.
63. As a user, I want to flip an image's role with one click, so that fixing a wrong guess is instant.
64. As a user, I want a ✕ on hover to remove an attachment, so that I can change my mind before sending.
65. As a user, I want Asset images placed in the email where they fit, so that my own photos are used.
66. As a user, I want Reference images used only as style and layout inspiration and never placed in the email, so that a screenshot I liked never ends up in my send.
67. As a user, I want the sent message to keep each attachment's role label, so that the history shows how each image was used.
68. As a user, I want the Assistant to describe a Reference result as "in the style of", so that I don't expect a pixel-perfect copy.

### Images

69. As a user, I want the Assistant to use my Brand kit logo automatically, so that every email carries my brand.
70. As a user, I want the Assistant to fill images I didn't provide with fitting stock photos, so that the first version looks finished.
71. As a user, I want to swap any image the Assistant chose, by hand or by asking, so that I always have the final say.
72. As a user, I want stock photos to carry any attribution the provider requires, so that I'm not exposed to licensing problems.

### Quick actions on text

73. As a user selecting text, I want a floating bar with ✦ Shorten · Longer · Tone ▾ · Translate ▾ · Ask…, so that common rewrites are one click.
74. As a user, I want Tone to include "Match my Voice", so that off-brand copy can be brought back in line.
75. As a user, I want Translate to offer common languages, so that I can localise a line quickly.
76. As a user, I want "Ask…" to open the Assistant with that text as the Scope, so that I can type a custom request.
77. As a user, I want Quick actions to show in the Conversation as compact one-line entries, so that they're recorded without cluttering it.
78. As a user, I want Quick actions to be revertable like any Turn, so that a bad rewrite is easy to undo.
79. As a user, I want Quick actions to follow my Voice, so that rewrites sound like my brand.

### Brand kit

80. As a Workspace member, I want a Brand kit page in Workspace settings, so that our brand lives in one place for every project.
81. As a Workspace member, I want to upload a logo, so that the Assistant uses it.
82. As a Workspace member, I want to set brand colours with names (Primary, Text, Surface, Accent…), so that the Assistant uses them correctly.
83. As a Workspace member, I want to set heading and body fonts, with email-safe fallbacks added automatically, so that emails stay readable everywhere.
84. As a Workspace member, I want to describe our Voice (tone words, do and don't rules, example copy), so that generated copy sounds like us.
85. As a Workspace member, I want every part of the Brand kit to be optional, so that I can start with just a logo.
86. As a user in the editor, I want the Style drawer to show a compact Brand kit row with "Edit ›", so that I can see and change it without leaving the Canvas.
87. As a user, I want "Edit ›" to slide the Brand kit editor over the Canvas, so that a quick change doesn't navigate me away.
88. As a user, I want a link from that panel to the full settings page, so that I have room for longer edits like Voice examples.
89. As a user, I want the colour picker to show Brand kit colours first and offer "＋ Add to Brand kit", so that the brand grows from what I'm already doing.
90. As a user, I want the font dropdown to show Brand kit fonts first and offer "＋ Kit", so that the brand fonts are one click away.
91. As a user, I want to ask the Assistant to change the Brand kit ("make this rust colour our accent"), so that I can update it in chat.
92. As a user, I want the Assistant to confirm before changing the Brand kit ("Update Brand kit" or "Just this email"), so that I never change every project by accident.
93. As a user, I want every Brand kit editing surface to warn that changes apply to every project in the Workspace, so that the scope is always clear.
94. As a user with no Brand kit, I want a gentle nudge to set one up, so that I know it would improve results.
95. As a user, I want "✦ Fill this in with the Assistant" on the Brand kit page, so that I can set it up by answering questions.

### Save section

96. As a user, I want "★ Save" in the Section toolbar, so that I can keep a Section I like.
97. As a user saving a Section, I want to name it and pick a Category, so that I can find it later.
98. As a user, I want the Assistant to suggest the name ("3 bestsellers grid"), so that saving is quick.
99. As a user, I want saved Sections to show in Add component under "Your Workspace → ★ Saved", so that I can reuse them in any project.
100. As a user, I want each Saved component item to show who saved it, so that the team knows where it came from.
101. As a teammate, I want Saved component items shared across the Workspace, so that the whole team reuses the same blocks.
102. As a user, I want saving to work for any Section, hand-built or Assistant-written, so that saving isn't tied to AI.

### Subject line and Preview text

103. As a user, I want a Subject line field in the Style drawer next to Preview text, so that the email's inbox appearance is set in one place.
104. As a user, I want character counts on Subject line and Preview text, so that I don't write something inboxes will cut off.
105. As a user, I want "✦ Suggest" on each field to offer options in my Voice, so that I can pick a good subject quickly.
106. As a user, I want the Assistant to write both fields on the first build and update them when the email's purpose changes, so that they match the content.
107. As a user exporting, I want the Export dialog to show the Subject line and Preview text prefilled and editable, so that I check them at the moment they matter.
108. As a user, I want Export to use the Subject line (not the project title) as the subject, so that my recipients see the right subject.

### Removing the old AI

109. As a user, I want the old prompt box gone from the Connected apps panel, so that there's one clear way to use AI.
110. As a developer, I want the old single-prompt AI endpoint, prompt-building and provider setup removed, so that the new Assistant isn't shaped by old code.

### Usage and safety

111. As the business, I want usage (Turns and AI tokens) recorded per Workspace from day one, so that limits and pricing can be decided from real numbers before launch.
112. As a user asking for something email can't do (video, forms, animation, non-email-safe fonts), I want the Assistant to say so and offer the closest thing that works, so that I'm never given a broken email.
113. As a user, I want the Assistant to reply in the language I write in, so that it feels natural.

## Implementation Decisions

### Ownership: the backend is the Assistant's engine

- The **backend owns everything a Turn does**:
  - receives the message, Scope and Attachments
  - calls the AI
  - checks every proposed change
  - applies the accepted changes to the stored design
  - streams them to the Canvas
  - stores the Turn's checkpoint
- The frontend renders what arrives. It never applies AI output on its own.
- This keeps one source of truth for Revert and the shared Conversation, means checks can't
  be skipped, and lets a later MCP server reuse the same engine.
- **Before a Turn:** the frontend saves any pending edits. The Canvas is then locked, so the
  backend can safely own the design until the Turn ends.
- **After a Turn:** the frontend reloads the changed Sections, recompiles, and saves the
  Compiled email HTML (the frontend is still the only producer, ADR-0005). Until that save,
  the Source hash correctly marks the stored HTML as out of date.
- The engine talks to the AI through a **provider interface** (send messages, attachments
  and a tool catalogue; receive streamed text and tool calls). No provider-specific types
  leak past it. Which provider and model to use is decided by testing. Images (Assets and
  References) are passed to the model as vision inputs.

### The change vocabulary

The AI proposes changes only as **tool calls** from a fixed catalogue, and each one is
checked before it's applied. This builds on the edit types the canvas history already
uses:

- **Section-level:**
  - insert a Section from a Component item or Saved component item, at a position
  - write a new Section (an element tree)
  - remove a Section
  - move a Section
  - duplicate a Section
- **Element-level, inside a Section:**
  - set text content
  - set an attribute (`src`, `href`, `alt`…)
  - set a style property
  - duplicate an element
  - move an element
- **Project-level:**
  - set a project style (layout, background colour, font family, button colour,
    background image)
  - set the Subject line
  - set the Preview text
- **Non-design:**
  - reply text to the user
  - ask a clarifying question (ends the Turn with no changes)
  - suggest follow-ups
  - propose a Brand kit change (applied only when the user confirms)
  - search stock photos

Checks, all enforced by the backend:

- **Scope:** a change outside the Turn's Scope is rejected. Section Scope allows changes
  inside that Section only. Element Scope allows that element only. Gap Scope allows
  inserting Sections at that position only. No Scope means the whole design.
- **Element model:** written Sections and style changes must use the existing element
  shape and the per-tag allowed style lists. Anything else is rejected.
- **Desktop and mobile:** a style change carries both values unless the user asked for one
  breakpoint. A build sets both.
- **References:** a change that would place a Reference image's URL in the design is
  rejected.
- A rejected change is reported back to the AI so it can correct itself within the Turn.
  The user only sees changes that were applied.

### Data model (schema changes)

- **Conversation:** one per project. Belongs to the project's Workspace.
- **Turn:**
  - who sent it
  - the user's message
  - Scope
  - Attachments, each with a role (Asset or Reference) and an uploaded image URL
  - the Assistant's reply text
  - a change summary (the "N changes" list)
  - follow-up suggestions
  - status: running, done, stopped, failed or reverted
  - a **checkpoint**: a snapshot of the whole design (all Sections, project style,
    Subject line, Preview text) taken when the Turn starts
  - token usage
  - timestamps
  - a flag marking Quick action Turns (shown compactly)
- **One running Turn per project**, enforced in the database (for example a unique
  constraint on the project's running Turn) so two simultaneous requests can't both start.
- **Section:** a Section no longer has to come from a Component item. Sections the
  Assistant writes have no library link, and the existing "merge library updates into
  projects" step skips them.
- **Saved component items:** Component items gain an optional owning Workspace. A missing
  owner means the global Component library. Owned ones are visible only to that Workspace
  and record who saved them.
- **Brand kit:** stored on the Workspace, every part optional:
  - logo (image URL)
  - named colours
  - heading and body fonts (email-safe fallbacks added at Compile)
  - Voice: tone words, do rules, don't rules, example copy
- **Project:** gains a **Subject line** field. Preview text already exists in project style.
- **Usage:** each Turn records its tokens. A per-Workspace total can be calculated. No
  limits are enforced yet.
- Pre-launch: change schemas freely, with no data migration.

### API contracts (backend)

- **Start a Turn:** message, Scope, Attachments, and an optional Quick action preset.
  - Returns a **stream** (Server-Sent Events) of events: reply text, each applied change
    (with the resulting Section or element state, so the frontend can render it), progress
    ("Adding the CTA · 3 of 5", which Section is being written), follow-up suggestions,
    Brand kit proposals, and a final event with the Turn's change summary and status.
  - Fails with a conflict if a Turn is already running on the project, naming who is
    running it.
- **Stop:** ends the running Turn. Changes already applied stay. Status becomes stopped.
- **Read the Conversation:** paged list of Turns, plus the running Turn if any.
- **Revert preview:** returns the checkpoint design for a Turn, plus a count of what would
  be lost (later Turns, and whether manual edits happened since). Doesn't change anything.
- **Revert:** restores a Turn's checkpoint and marks that Turn and every later one as
  reverted. Not allowed while a Turn is running.
- **Brand kit:** read and update the active Workspace's Brand kit, plus "apply a proposed
  change" for the Assistant's confirm card.
- **Saved component items:** save a Section (name, Category), list a Workspace's Saved
  component items, rename, delete.
- **Suggest:** returns 3 Subject line or Preview text options in the Voice. It doesn't
  start a Turn or change anything until the user picks one, which is then an ordinary
  field edit.
- **Stock photos:** search goes through the backend (keys stay server-side). Results
  carry any attribution the provider requires. Provider: Unsplash or Pexels, chosen while
  building.
- Attachment upload reuses the existing image upload (Cloudinary).
- Errors: 404 for people outside the Workspace, 409 for a running Turn, 422 for invalid
  input. Messages are readable as-is.

### Frontend

- **Assistant drawer:** first icon in the left bar, 320px wide. It opens on send from the
  empty-project prompt and stays open, and an empty project whose Conversation has
  started opens on it.
  - Short replies with "N changes ▸" to open the list, Revert next to it, and the sender's
    name on each message.
  - Follow-up chips. Quick action Turns shown as compact one-line entries.
- **Empty project:** big centred prompt with starter chips, a "Using Brand kit…" line and
  "or start from components". On send it moves into the drawer.
- **Scope:** the current selection becomes a chip in the composer, and the placeholder
  follows it. ✕ or clicking empty Canvas clears it. Hovering between Sections shows "✦
  Insert here".
- **Attachments:** each thumbnail has an "In email ⇄ Reference" toggle label (the
  Assistant's guess pre-filled), and a ✕ on hover to remove it.
- **During a Turn:**
  - The Canvas and style panels are locked. The Section being written glows ("✦
    Writing…").
  - A status pill on the Canvas shows progress, with Stop. The composer has the same Stop.
  - Clicking the locked Canvas shows a short note and nudges the pill.
- **Undo:** the local undo stack is cleared when a Turn starts. Cmd+Z right after a Turn
  reverts that Turn, through the server.
- **Revert:**
  - Clicking Revert puts the Canvas into a read-only preview of the checkpoint, with a
    banner showing what will be lost and Cancel / Revert.
  - Replies that would be lost fade out in the chat. Confirming reloads the design.
- **Quick actions:** a floating bar above selected text with ✦ Shorten · Longer · Tone ▾
  (including Match my Voice) · Translate ▾ · Ask…. Each one starts a Turn with that text
  element as the Scope.
- **Brand kit:**
  - New **Workspace settings** page with a Brand kit tab. It's the same settings page the
    roles-and-permissions Members work needs, so whichever ships first builds it.
  - In the editor, a compact Brand kit row in the Style drawer opens the same Brand kit
    editor as a panel over the Canvas.
  - The colour picker and font dropdown list Brand kit items first, with "＋ Add to Brand
    kit".
  - The Assistant's Brand kit confirm card offers "Update Brand kit" or "Just this email".
  - Every editing surface warns that changes apply to the whole Workspace.
- **Save section:** "★ Save" in the Section toolbar opens a popover (name pre-filled by
  the Assistant, Category). Saved items appear in Add component under "Your Workspace → ★
  Saved", showing who saved them.
- **Subject line:** a field in the Style drawer next to Preview text, both with character
  counts and "✦ Suggest". The Export dialog shows both prefilled and editable, and every
  Connector's Export uses the Subject line where today it uses the export title.

### Removing the old AI (ships first, on its own)

Delete:
- the old prompt form, and its mount in the Connected apps panel
- its store state and actions
- the client-side code that applies its changes
- the backend endpoint, controller, validator and service method
- the LLM service with its inline prompt
- the OpenAI secret config entry and the `openai` dependency

The new provider interface is built fresh.

### Dependencies

- **Workspaces** come from the roles-and-permissions work. Until that lands, "the
  Workspace" means the user's current Company/Workspace record (mid-rename), and
  Conversation, Brand kit and Saved component item ownership hang off it.

## Testing Decisions

- **What a good test is:** it drives the system from the outside and checks only what
  comes out: response status, response or stream events, and the design as read back
  through the API. No assertions about internal functions, prompt wording or how data is
  stored.
- **Seam 1: the backend HTTP API (the main one).**
  - Tests run real requests through `server` with supertest.
  - Two boundaries are mocked:
    - the **AI provider**, via the provider interface, which returns pre-written
      sequences of tool calls and text
    - the **stock photo provider**
  - What they cover:
    - A built-in Turn applies its changes, which can be read back from the project.
    - Out-of-Scope changes are rejected, for Section, element and gap Scope.
    - Style properties outside the allowed list are rejected.
    - Element shapes that are invalid are rejected.
    - Desktop and mobile values are both set.
    - A Reference image URL can't be placed in the design.
    - A second Turn on the same project gets 409.
    - Stop keeps the changes already applied and marks the Turn stopped.
    - A failed AI call leaves a consistent design and a failed Turn.
    - Revert preview changes nothing.
    - Revert restores the checkpoint exactly (Sections, style, Subject line, Preview text)
      and marks later Turns reverted.
    - Revert is refused while a Turn is running.
    - The Conversation can be read by Workspace members and returns 404 to non-members.
    - Brand kit can be read and updated, and every field is optional.
    - The Assistant's Brand kit proposal changes nothing until it's applied.
    - Saved component items can be saved, listed, renamed and deleted, and are visible
      only to their Workspace.
    - Sections the Assistant writes are skipped by the library-merge step.
    - The Subject line field can be read and written, and Export uses it (connector
      network mocked as today).
    - Suggest returns options and changes nothing.
    - Usage is recorded per Turn.
    - Removing the old endpoint: it returns 404.
    - The Turn stream's events match the **shared stream examples** (see seam 2).
- **Seam 2: the real frontend app in Playwright, with the backend faked at the network.**
  - A second Playwright project (next to the golden one) starts the dev server and opens
    the real editor.
  - Every backend call is answered by a fake: project and Conversation reads, saves, and
    the Turn stream, which replays a pre-written list of events.
  - Nothing real runs behind it: no backend, database or AI.
  - **Shared stream examples:** one set of example Turn event sequences (a build, a
    scoped edit, a stopped Turn, a failed Turn, a Brand kit proposal) is the contract
    between the two sides. The backend tests check the stream matches them, and these
    tests replay them.
  - Keep it small: one test per behaviour, about 15–20 in total. Check only what the
    user sees and the requests the app sends.
  - What it covers:
    - **Starting and building:**
      - The empty-project prompt moves into the drawer on send.
      - Streamed changes appear on the Canvas, the Section being written glows, and the
        progress pill updates.
    - **During a Turn:**
      - The Canvas is locked, and clicking it shows the note.
      - Stop (pill or chat) sends stop and unlocks the Canvas.
      - A 409 shows "X is using the Assistant…".
      - Pending edits are saved before the Turn request goes out.
      - After a Turn the changed Sections reload, and a recompile and save happen.
    - **Revert:**
      - The preview is read-only, shows the banner, and fades the right replies.
      - Cancel sends nothing. Confirm reloads the design.
      - Cmd+Z right after a Turn reverts it.
    - **Scope:**
      - Selecting gives the right chip and placeholder.
      - ✕ or clicking empty Canvas clears it.
      - A gap shows "Insert here".
      - The Scope is sent with the message.
    - **Attachments and Quick actions:**
      - The attachment toggle flips the role, and the role is sent.
      - Quick actions start a Turn scoped to the selected text.
    - **Saving and Export:**
      - The Brand kit panel and Save section popover send the right requests.
      - The Subject line field and Suggest work.
      - Export shows the Subject line and Preview text prefilled.
- **Seam 3: the existing golden Compile tests (reused, not new).** Add fixtures of
  Assistant-written Sections (multi-column grid, image + text, button rows, with mobile
  values) and check they compile to the expected email HTML like library Sections
  (ADR-0004, ADR-0008).
- **Prior art:**
  - Backend: the connectors tests (vitest + supertest through the HTTP seam, mocking only
    axios, with `setupUser`/`authPost`-style helpers in a local support file). New tests
    follow that style with their own support file.
  - Frontend: the existing Playwright setup and golden fidelity specs. The old Cypress e2e
    setup only has a placeholder test and isn't used.
- **Not tested automatically:**
  - Pixel-level visual appearance of the new UI (seam 2 checks behaviour, not looks).
  - The quality of the AI's output. That's covered by a hand-run set of sample prompts
    (see Further Notes), not CI.

## Out of Scope

- Usage limits, credits and pricing (decided before launch, after testing; usage is
  recorded now).
- An MCP server for outside AIs (a later project that reuses this engine).
- Image generation.
- Filling the Brand kit from a website URL, and URL attachments.
- Three layout directions before building.
- Importing an existing HTML email.
- Quick actions for images and Sections (text only in v1).
- Renaming code to match the glossary (`ComponentItem`, `Component` → Category,
  `ProjectComponent` → Section).
- Real-time co-editing and presence beyond "X is using the Assistant…".
- Pixel-perfect recreation of a Reference.
- Automated evaluation of AI output quality in CI.

## Further Notes

- **Sources:**
  - Decisions from the grilling and UI sessions: `.scratch/assistant/decisions.md`
  - Deferred ideas: `.scratch/assistant/deferred.md`
  - Picked UI mockups, each marked "Picked": `.scratch/assistant/ui/index.html` (run with
    the `assistant-ui-mockups` launch entry)
- **Glossary:** Assistant, Conversation, Turn, Revert, Scope, Attachment (Asset /
  Reference), Quick action, Section, Component item, Component library, Saved component
  items, Category, Brand kit, Voice, Subject line, Preview text (`CONTEXT.md`).
- **ADRs:** 0007 (Revert restores a checkpoint, not a selective undo) and 0008 (the
  Assistant may write its own Sections), both in the backend's decision log.
- **AI quality check:** keep a small set of sample prompts with expected properties ("has
  a CTA", "uses Brand kit colours", "Subject line under 60 characters", "nothing outside
  Scope changed"). Run it by hand against candidate providers and models to pick one,
  and again after prompt changes.
- **Tickets:** 13 vertical slices in `.scratch/assistant/issues/` (01 removes the old AI; 01–05 can start in parallel).
