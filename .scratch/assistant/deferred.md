# Assistant: deferred ideas

Things we decided **not** to build in the first version of the Assistant, kept here so they
aren't forgotten. Terms are defined in `CONTEXT.md`.

## Brand from a website URL
Status: needs-triage

Paste a URL and the Assistant fills the Brand kit from it (logo, colors, fonts, Voice), as
Postcards does. v1 fills the Brand kit by hand or by asking in the chat. Needs scraping.

## Image generation
Status: needs-triage

v1 images are the user's own (Brand kit logo, chat attachments) first, then stock photos to
fill gaps. Generation (as in Stripo and RGE) is deferred because each image costs money and
it needs credits and limits decided first.

## Three directions before building
Status: needs-triage

Flodesk-style: the first prompt gives 3 rough layout directions to pick from. v1 builds one
design straight away (asking a short question first only if the prompt is vague), and
variety comes from the chat plus Revert.

## Separate features the Assistant could later use
- **Import an existing HTML email** (sheet gap, 4/6, sized L), then "edit it with the
  Assistant".
- **URL attachments** ("announce this product page"). They need the same scraping as brand
  from URL.

## Naming cleanup
Code names don't match the glossary: `ComponentItem` = Component item, `Component` =
Category, `ProjectComponent` = Section. We decided to rename later, not now.

## Quick actions beyond text
Status: needs-triage

v1 Quick actions only cover text (paragraphs, headings, button labels). Later ideas:
images ("find a different photo", "write alt text") and Sections ("try another version").
Until then the user selects the thing and asks in the chat.

## Usage limits and pricing
Status: needs-triage

Decide before launch, after a lot of testing. Options discussed: unlimited in beta, a daily
cap per Workspace, or credits. Whatever we pick, record usage per Workspace from day one so
the decision is based on real numbers.

## MCP server
Status: needs-triage

Let outside AIs (Claude, ChatGPT) build and edit Drawberry emails. Postcards, Knak and RGE
have one. It's a separate project after the Assistant ships, but the Assistant's
build-and-edit engine should be designed so MCP can reuse it rather than duplicate it.

## Subject line for Connectors without one
Status: needs-triage

Parked until the end of the Assistant work (ticket 03 follow-up). Mailchimp, Klaviyo,
Mailgun and Mailjet templates don't set a subject, yet the Export dialog still asks for a
Subject line when exporting to them. Options: send it where the provider allows (Mailjet's
template content takes `Headers.Subject`), or hide/annotate the Subject line field for those
Connectors.
