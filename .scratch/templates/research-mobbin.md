# How other apps present templates (Mobbin, 2026-12-23)

Research before rebuilding Templates on `fix/trust-group`. The first Templates will be the user's 12 projects. The spec and Figma notes stay in the main checkout's `.scratch/templates/`.

## Two places templates live

1. **A gallery before you start**, full page or modal. This is how most email tools do it:
   - [Mailchimp](https://mobbin.com/screens/47854fa3-cef9-4c87-a316-bb0cdaec2e52): filters for Email Purpose / Industry / Style.
   - [HubSpot](https://mobbin.com/screens/a1d874b0-6d9a-4459-8610-ef28a25998b3): category list with counts.
   - [Kit](https://mobbin.com/screens/df5477fd-80b1-4025-9efb-c959cad62580)
   - [Klaviyo](https://mobbin.com/screens/794aa72a-9a76-414e-90b0-1f11c1645e71)
   - [Flodesk](https://mobbin.com/screens/ae778614-ca13-466e-a21e-514fb7de721a)
   - [Kajabi](https://mobbin.com/screens/bdd70bc3-249c-4fc6-a557-548f7a041ff0)

   Mailchimp also asks up front: [From scratch / Basic layout / Fully designed template](https://mobbin.com/flows/0eaea142-70d9-41dc-a068-af353f9aa8ca).
2. **A panel inside the editor**, beside the other things you can add. This is how canvas tools do it:
   - [Superhuman Docs](https://mobbin.com/screens/fedb8149-67c5-40d3-bebe-0c3f93606db5): Insert panel tabs, Building blocks | Templates. Closest to our Components | Templates idea.
   - [Adobe Express](https://mobbin.com/screens/305e845b-9e1f-4427-8d32-2e3a3ac6b006)
   - [Magnific](https://mobbin.com/screens/a8c01431-c9bc-4d29-8541-f1731c986baa)
   - [PandaDoc](https://mobbin.com/screens/04debcb9-a9a9-4a9f-9212-171be2a815bd): strip of starters on an empty page.

## Patterns that repeat

- **Thumbnails** are tall crops of the whole email (top part shown), with the name under it. Flodesk adds small category tags (e.g. "WELCOME, SHARE NEWS"). No one shows a plain icon for an email template.
- **Categories by purpose, in plain words:**
  - Flodesk asks "What's your goal?": Welcome, Share news, Make money, Say thanks, Inspire.
  - HubSpot uses types with counts: Ecommerce 21, Event 7, Newsletter 4…
  - Industry and style come later, as filters, once there are many templates.
- **"Start from scratch" sits first** in the grid: HubSpot, [Framer](https://mobbin.com/screens/d7644164-d6dc-4ea2-9f1c-e07d37701bf4), [Customer.io](https://mobbin.com/screens/7c0c11fb-fdf3-487f-9419-557eba4d4fae).
- **Preview before use** is optional:
  - [Salesforce](https://mobbin.com/screens/54491d87-66f5-49cb-a229-47e179f62c29) has a preview pane.
  - [WRITER](https://mobbin.com/screens/7c997169-30bb-4efc-894e-b7caddc2b8dc) shows Preview / Edit on hover.
  - Mailchimp goes straight to the editor.
- **"Your templates" next to the team's:**
  - HubSpot: Saved templates.
  - [Figma](https://mobbin.com/screens/867587c7-93da-4e00-ace0-0a273254ff25): "From your team".
  - [HoneyBook](https://mobbin.com/screens/bf3e38c2-8a45-4cf3-ad19-e9645c21bef5): Made for you.

  Out of scope for now, but the categories should leave room for it.

## Proposed categories for the 12 projects

| Category | Templates |
|---|---|
| Welcome | Personal Welcome Letter |
| Newsletter | Monthly Newsletter Digest, Launch Recap Letter |
| Product launch | Video App Launch, Playful Product Launch, Sneaker Collab Drop |
| Sale & promotion | Holiday Sale Offer, Winter Essentials Promo, Creator Store Promo |
| Thank you & occasions | Thank You Surprise, Birthday Coupon |
| Event | World Tour Event Invite |

Room to grow: Account & transactional (password reset, order confirmation) and Abandoned cart, shown only once they have Templates.
