# Spec: Workspaces, roles & permissions

Status: ready-for-agent

## Problem Statement

Drawberry is single-player. Every account gets its own private space at signup, and
everything a person makes (projects, folders, saved components, colors, Connections) is
visible only to them. A team can't work together: a designer can't hand a project to a
teammate, a marketing lead can't review a draft without being sent a public link, and an
agency can't keep a client's emails in one shared place. The only way to share today is
the public view-only preview link, which gives no editing and no control over who sees what.

## Solution

Drawberry gets **Workspaces**. A Workspace is the shared space a team works in, and
everyone invited into it can see its projects. What they can *do* depends on their
**Role** in that Workspace: Owner, Admin, Editor or Viewer. One login can belong to
several Workspaces and switch between them, so a freelancer can keep a personal
Workspace and also be a member of a client's.

Everyone still gets a personal Workspace at signup and is its Owner, so a solo user's
experience doesn't change. Workspace Owners and Admins invite people by email and pick
their Role. Invitees who already have an account accept and the Workspace shows up in
their switcher. Invitees without one sign up first and then land in the Workspace.

The public view-only preview link stays as it is.

## User Stories

### Workspace basics

1. As a new user, I want a personal Workspace created when I sign up, so that I can start designing without setting anything up.
2. As a new user, I want to be the Owner of my personal Workspace, so that I have full control over it.
3. As a user, I want to rename my Workspace, so that it reflects my team or brand rather than my first name.
4. As a user, I want to create additional Workspaces, so that I can keep separate clients or teams apart.
5. As a user in several Workspaces, I want a Workspace switcher, so that I can move between them without logging out.
6. As a user, I want the app to remember the last Workspace I used, so that I land where I left off.
7. As a user, I want everything I see (projects, folders, saved components, colors, Connected apps) to belong to the active Workspace, so that one client's work never leaks into another's view.
8. As a user, I want to see my Role in the active Workspace, so that I understand what I can and can't do.

### Inviting & membership

9. As a Workspace Owner, I want to invite people by email, so that my team can collaborate with me.
10. As a Workspace Admin, I want to invite people by email, so that I can onboard teammates without involving the Owner.
11. As an inviter, I want to choose the invitee's Role when I invite them, so that they get the right access from the start.
12. As an inviter, I want to see pending Invites, so that I know who hasn't joined yet.
13. As an inviter, I want to resend a pending Invite, so that someone who lost the email can still join.
14. As an inviter, I want to revoke a pending Invite, so that a mistaken or outdated invite can't be used.
15. As an invitee with an account, I want to accept an Invite in one click, so that the Workspace appears in my switcher.
16. As an invitee without an account, I want the Invite to take me through signup and then into the Workspace, so that joining takes one flow.
17. As an invitee, I want to decline an Invite, so that I'm not added to Workspaces I don't want.
18. As an invitee, I want an Invite to only work for the email it was sent to, so that a forwarded invite can't be used by someone else.
19. As an invitee, I want Invites to expire after a while, so that old links can't be used indefinitely.
20. As a user, I want inviting an email that's already a Member to be rejected clearly, so that duplicates don't pile up.
21. As a Member, I want to leave a Workspace, so that I can remove myself when a project ends.
22. As an Owner, I want to be prevented from leaving my Workspace until I transfer ownership, so that a Workspace is never left without an Owner.
23. As a user, I want to always keep at least one Workspace, so that I'm never locked out of the app with nowhere to land.

### Managing Members & Roles

24. As an Owner or Admin, I want a list of Members with their Roles, so that I can see who has access.
25. As an Owner or Admin, I want to change a Member's Role, so that access can change as responsibilities do.
26. As an Owner or Admin, I want to remove a Member, so that people who leave the team lose access immediately.
27. As an Admin, I want to be prevented from changing the Owner's Role or removing the Owner, so that Admins can't take over a Workspace.
28. As an Admin, I want to be prevented from promoting anyone to Owner, so that ownership changes only through the Owner.
29. As an Owner, I want to transfer ownership to another Member, so that the Workspace can outlive my involvement.
30. As an Owner who transfers ownership, I want to become an Admin, so that I keep management access unless I choose to leave.
31. As an Owner, I want to delete the Workspace, so that I can clean up when it's no longer needed.
32. As a removed Member, I want my requests to the Workspace to stop working right away, so that access control is real and not just hidden UI.

### Projects & folders

33. As an Editor, I want to create projects in the Workspace, so that my work is shared with the team.
34. As an Editor, I want to edit any project in the Workspace, so that teammates can pick up each other's work.
35. As an Editor, I want to duplicate, move, rename and delete projects, so that I can organise the Workspace.
36. As an Editor, I want to create, rename and delete folders, so that the team can organise projects together.
37. As a Viewer, I want to open any project read-only, so that I can review designs without risk of changing them.
38. As a Viewer, I want to copy a project's public preview link, so that I can share it with stakeholders outside Drawberry.
39. As a Viewer, I want editing controls hidden or disabled, so that I'm not offered actions I can't take.
40. As a Member, I want to see who created a project, so that I know who to ask about it.
41. As a Member, I want project history (undo/redo) to keep working when teammates have edited the project, so that collaboration doesn't break editing.

### Saved components & colors

42. As an Editor, I want saved components to be shared across the Workspace, so that the team reuses the same blocks.
43. As an Editor, I want saved colors to be shared across the Workspace, so that the team keeps one brand palette.
44. As a Viewer, I want to see saved components and colors without being able to change them, so that I can review the brand kit.

### Connections & Export

45. As an Admin, I want to connect and disconnect Connectors for the Workspace, so that the team shares one set of Connected apps.
46. As an Editor, I want to Export a project to any of the Workspace's Connections, so that I can push my work without needing my own credentials.
47. As an Editor, I want to be prevented from adding or removing Connections, so that only trusted people manage provider credentials.
48. As a Viewer, I want to be prevented from Exporting, so that read-only access can't push content into provider accounts.
49. As an Admin, I want Credentials to never be shown back to Members, so that a shared Connection doesn't leak secrets.

### Billing

50. As an Owner, I want the subscription to belong to the Workspace, so that the whole team gets the plan's features.
51. As an Owner, I want to be the only one who can change the plan, payment card or billing details, so that no one else can spend money on the Workspace.
52. As an Admin, Editor or Viewer, I want billing pages hidden from me, so that I'm not shown controls I can't use.

### Access rules (cross-cutting)

53. As a non-Member, I want requests for another Workspace's resources to behave as if they don't exist, so that Workspaces can't be discovered by guessing IDs.
54. As a Member without permission for an action, I want a clear "you don't have permission" response, so that I understand why it failed.
55. As a user, I want my account-level settings (name, email, password, profile picture) to stay mine regardless of Workspace, so that Workspace admins can't change who I am.

## Implementation Decisions

- **Vocabulary.** Use **Workspace** everywhere in new code and UI. "Company" is retired
  (see CONTEXT.md). The `company` module, schema, refs and routes are renamed to
  `workspace` as part of this work, not after it.
- **No migration.** Drawberry is pre-launch with no production data. Schemas are
  redesigned directly. Dev data can be wiped.
- **New concepts:**
  - **Membership**: links one User to one Workspace with exactly one Role. A User has
    many Memberships. A Workspace has exactly one Owner Membership at all times.
  - **Role**: a fixed enum: `owner`, `admin`, `editor`, `viewer`. No custom roles.
  - **Invite**: email, Workspace, Role, inviter, expiry, status (pending / accepted /
    declined / revoked / expired). It's accepted by the user whose email matches.
- **User no longer points at one Workspace.** The single `user.company` ref and the
  `isOwner` flag are removed. Ownership is a Role on a Membership. Signup creates a
  personal Workspace plus an Owner Membership.
- **Resource ownership moves to the Workspace.** Projects, project folders, project
  components (saved components), user colors and Connections are scoped by Workspace.
  Each keeps a `createdBy` user ref for attribution, but access is decided by
  Workspace + Role, never by `createdBy`. Admin-curated library components (the
  `component` / `component-item` modules) stay global.
- **History stays per user per project**, but reading or writing it requires access
  to the project's Workspace.
- **Subscription, card, billing and plan payment move to the Workspace.** Only the Owner
  can manage them. Seat counts and pricing are not part of this spec.
- **Active Workspace on each request.** The frontend sends the active Workspace ID on
  every authenticated request (a request header). A new backend middleware runs after
  `verifyAuth` and does the following:
  - resolves the caller's Membership for that Workspace and attaches Workspace + Role
    to the request
  - returns **404** if the caller isn't a Member, or the Workspace doesn't exist
  - returns **400** if the header is missing on a route that needs it
  Account routes (profile, password, list my Workspaces, accept Invite) don't need it.
- **Permission checks are declared per route** with a single guard that takes a
  permission name (e.g. `project:edit`, `members:manage`, `billing:manage`). A single
  permission table maps each permission to the Roles that hold it. Services never check
  roles inline. They receive the Workspace from the request and scope every query by it.
  A failed permission check returns **403**.
- **Permission table (decision):**

  | Permission | Owner | Admin | Editor | Viewer |
  | --- | :-: | :-: | :-: | :-: |
  | View projects, folders, saved components, colors | ✓ | ✓ | ✓ | ✓ |
  | Copy public preview link | ✓ | ✓ | ✓ | ✓ |
  | Create/edit/duplicate/move/delete projects & folders | ✓ | ✓ | ✓ | |
  | Create/edit/delete saved components & colors | ✓ | ✓ | ✓ | |
  | Export to a Connection | ✓ | ✓ | ✓ | |
  | Add/remove Connections | ✓ | ✓ | | |
  | Invite, change Role, remove Members (not the Owner) | ✓ | ✓ | | |
  | Rename Workspace | ✓ | ✓ | | |
  | Manage billing / subscription / cards | ✓ | | | |
  | Transfer ownership, delete Workspace | ✓ | | | |

- **Role-change invariants**, enforced in the backend:
  - Nobody can assign `owner` through role-change. Ownership moves only through transfer.
  - Admins can't modify or remove the Owner.
  - The Owner can't leave or be removed without transferring first.
  - Transfer makes the old Owner an Admin.
  - A user can't leave their last Workspace.
- **API surface (new):**
  - list my Workspaces with my Role
  - create, rename and delete a Workspace
  - list Members
  - change a Member's Role
  - remove a Member
  - leave
  - transfer ownership
  - create, list, resend and revoke Invites
  - accept and decline an Invite
  Existing resource routes keep their shape but become Workspace-scoped through the
  middleware.
- **Invite email** goes through the existing transactional email path (Postmark). The
  link carries a single-use token. Acceptance requires a logged-in user whose email
  matches the Invite. Signup through an Invite link accepts it automatically on
  successful registration.
- **Frontend:**
  - Store the active Workspace (persisted) and attach it to every API call.
  - Add a Workspace switcher in the header, plus a Members & Invites settings page.
  - Hide or disable controls the current Role can't use, using the same permission
    names the backend uses. This is cosmetic only, because the backend is the authority.
  - The canvas opens read-only for Viewers.
- **Errors:** 404 for non-Members (no existence leak), 403 for Members without
  permission, with a human-readable message the frontend shows as-is.

## Testing Decisions

- **One seam: the backend HTTP API.** Every permission rule and invariant is tested by
  sending real requests through `server` with supertest, as Users with each Role (and as
  a non-Member), and checking only the response status and body. No unit tests of the
  middleware, guard or permission table in isolation, and no assertions about how roles
  are stored.
- **What a good test looks like:** set up a Workspace with one Member per Role through
  the public API (register → create/invite → accept). Then assert the response for one
  action across all four Roles plus a non-Member. Table-driven tests over the
  permission table are encouraged.
- **Modules covered through that seam:** workspace (CRUD, switch/list), membership
  (role change, remove, leave, transfer), invite (create/resend/revoke/accept/decline,
  expiry, email-match), and Workspace scoping of project, project-folder,
  project-component, user-color, connectors (connect/disconnect/export), and billing
  routes.
- **Required invariant tests:**
  - Admins can't touch the Owner.
  - Nobody can role-change anyone to `owner`.
  - The Owner can't leave without transferring.
  - A user can't leave their last Workspace.
  - Removed Members get 404 immediately.
  - A forwarded Invite fails for the wrong email.
  - An expired or revoked Invite fails.
  - Cross-Workspace ID guessing returns 404.
- **Boundary mocking:** mock only outbound network (axios for Connector providers, the
  email sender for Invites), as the connectors tests already do.
- **Prior art:** the backend `test/connectors/connectors.test.ts` (vitest + supertest
  through the HTTP seam, mocking only axios, `setupUser`/`authPost`-style helpers in a
  local support file), and the older mocha-based `test/user/*.test.ts` for
  register-then-call flows. New tests use the vitest style.
- **Frontend:** no dedicated tests. Role-gated UI is cosmetic and covered by the
  backend's enforcement.

## Out of Scope

- Per-project sharing or guest access for people outside a Workspace.
- Custom roles or per-resource permission overrides.
- Seat-based pricing, plan limits on member count, or any pricing change.
- Real-time co-editing, presence or conflict resolution when two Members edit one project at once.
- Comments, approvals or review workflows.
- SSO / SCIM / domain-based auto-join.
- Audit log UI. Project logs keep recording but aren't surfaced.
- Drawberry staff admin (the separate `Admin` model) stays as it is.
- Changes to the public view-only preview link.

## Further Notes

- **Settled in grilling:** collaboration is Workspace-based (not per-project), and the
  shared space is called **Workspace**, with "Company" retired.
- **Assumed, not confirmed** (grilling stopped before these were reached). Revisit
  before implementing if any feel wrong:
  - one User can be in many Workspaces
  - the four fixed Roles and the permission table above
  - Connections are shared per Workspace
  - the subscription belongs to the Workspace
  - saved colors are shared per Workspace
  - the active Workspace travels as a request header rather than a route prefix
- Many Workspaces per User is hard to reverse, and a reader may wonder why. It's worth
  an ADR in the backend log once confirmed.
- The `Workspace`, `Membership`, `Role` and `Invite` terms should go into CONTEXT.md once
  the assumptions above are confirmed. Only `Workspace` is recorded so far.
