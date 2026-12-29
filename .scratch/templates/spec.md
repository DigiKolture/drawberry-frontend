# Spec: Templates (whole emails from the Components panel)

Status: ready-for-agent. The UI was redesigned on 2026-12-24 (see "Design decisions,
2026-12-24" below; mockups: https://claude.ai/artifact/XCWS4zJyzxzBQcVzDCc6mk). Where
that section and older text disagree, that section wins.

## Design decisions, 2026-12-24

Agreed with the user after the Mobbin research (`research-mobbin.md`) and four mockups.

1. **Two places.** Templates appear in a **Templates tab** in the editor's Add panel
   (Components | Templates), and on **All Projects**, through a "Start a project" area
   whose "Start from a template" card opens the **Template gallery** (decision 11).
2. **Categories, by purpose:** Welcome · Newsletter · Product launch · Sale & promotion ·
   Thank you & occasions · Event, in that order. A Category with no Templates turned on
   is hidden, so new ones (Account & transactional, Abandoned cart) appear only once they
   have Templates. A new Category is one more entry in `TEMPLATE_CATEGORIES`, nothing
   else.
3. **The first Templates are the user's 12 emails**, converted (see "The first
   Templates" below). They replace the earlier list of eight.
4. **Drag and click stay the way to add, as for components.** A Template card has no
   "Add to Canvas" button. Click adds it at the end; drag drops it at the drop line. The
   card shows a grab cursor.
5. **Preview without getting in the way of drag:**
   - On hover (and on keyboard focus), a **Preview** button (the word only, no icon)
     shows in the card's top-right corner. It's the only button on the card;
     the rest of the card is still drag and click. The thumbnail doesn't move.
   - **Preview opens a pop-up** (a modal over the editor). Left: the whole email,
     scrollable. Right: Category, name, a one-line description, the number of Sections
     with their Component Categories, then **Add to Canvas** (adds at the end, as a click
     does), **Replace design** and **Back to templates**. In a pop-up there's nothing to
     drag, so here the buttons are the way to add. Esc or × closes it. No extra copy
     under the buttons explains Replace.
   - **Replace design** shows only when the Canvas already has Sections. It removes
     every Section, adds the Template's, and sets the Template's email-wide styles, as on
     an empty Canvas. All of it is one history step, so one undo brings the old design
     and styles back. It's the way to switch to a different Template after starting from
     one. The flyout card gets no Replace button or icon: the card keeps only Preview, so
     a click anywhere else on it still adds (option E on the canvas).
6. **A Canvas that already has Sections:** click appends and drag places, with no prompt
   (Replace is only in the Preview pop-up, above).
   The project keeps its own email-wide styles. A toast says "<Template> added at the
   end." with **Undo**, which is the same single history step as the undo button.
7. **Cards:** a tall thumbnail of the top of the email, with the name under it. In the
   gallery the Category shows under the name too. The email is always scaled to the
   card's **full width** and aligned to the top; only the bottom is cut off by the
   card's height, never the sides. So every Template, whatever its width or length, fits
   its thumbnail the same way (no `object-fit: cover` crop).
8. **Template gallery** (was "New project gallery"; changed by decision 11). "Start from
   a template" on All Projects opens a dialog titled "Start from a template", with no
   line under the title (removed 2026-12-24). It holds **only
   Templates**: there is no Blank email card in it any more. Every Template card shows the
   same hover **Preview** button as in the editor. On the left: "All templates" with a
   count, then the Categories with counts. Clicking a Template card makes the project from
   it and opens the Canvas with the Template's email-wide styles, as on an empty Canvas.
   In the gallery the Preview pop-up's main button reads **Start with this template**.
9. **Thumbnails stay live HTML**, as before.
10. **Both flyouts get narrower, together.** Today the components flyout is 460px (a
    600px preview at `zoom: 0.7` plus 20px padding each side) and covers most of the
    Canvas. Both the components and the Templates flyout change to `zoom: 0.5`: 340px
    (300px previews + 40px). They stay the same width and in the same place, so both tabs
    feel the same. This is a build item of the Templates work (see Order of work), and it
    changes `.component__items__list__item.sm` in `src/assets/css/pages/canvas/sidebar.css`
    as well. The Preview pop-up keeps **Add to Canvas** (confirmed 2026-12-24).
11. **"Start a project" on All Projects** (mockup F). The "+ Create new project" button
    goes. At the top of the page, a **"Start a project"** label sits over two equal cards side by side:
    - **Start from scratch**, "Build from a blank email". It makes an empty project and
      opens the Canvas, as New Project does today. Its picture is the designed blank
      email sheet: on the card's `grey-40` ground a small email sheet (a logo dot, a
      title bar and a text line, centred, then two light grey boxes side by side; nothing
      blue, so it doesn't read as a Template) peeks up from the bottom centre.
    - **Start from a template**, "Browse ready-made emails". It opens the Template
      gallery (decision 8). Its picture is a fan of three real Template thumbnails, one
      in front and two tilted behind, so it reads as templates.
    - On hover a card gets a little lighter and its picture rises a few pixels; the fan
      also spreads a little. Nothing moves with Reduce Motion on. Both cards are links,
      reachable by keyboard.
    - **With no projects yet** (2026-12-24), the page shows its welcome line, "Start
      designing your audience's inbox", then the two cards without the "Start a
      project" label, so three headings don't stack up.
    - **No New Folder button** (corrected 2026-12-24): folders aren't reachable in the
      app today. Commit `a3f79cd` (April 2024) replaced the Create menu (New Project /
      New Folder) with a direct "Create new project" button, and no folder list shows.
      A New Folder button would make folders nobody can see, so it waits until folders
      come back as a feature.
    - **Search sits on the Projects row** (2026-12-24): the "Projects" heading on the
      left, Search on the right, under the cards. The cards stay while searching, so
      the field doesn't move as you type.
    - The Start a project area shows in every folder view and on an empty projects list.

## Problem Statement

You build an email in Drawberry one Section at a time, picking a Component item from the
Components panel for each one. That works if you already know what an email should look like. Someone
who doesn't (a non-designer, or anyone in a hurry) starts from an empty Canvas and has to
work out which Sections a welcome email or an abandoned-cart email needs, in what order,
and with what words.

There's no way to start from a whole, finished email. And because Drawberry's syntax is
what makes a design editable in Layers and the edit panel, a template pasted in from
elsewhere wouldn't work: it has to be built from the app's own Component items.

## Solution

The Components panel gets two tabs: **Components** and **Templates**. A **Template** is a
whole email made of ordinary Sections, each based on a Component item from the Component
library, with its own content.

- **Same interaction as components.** The Templates tab lists Categories. Clicking a
  Category opens a list of live thumbnails, each one the whole email scaled to the list's
  width. Clicking a thumbnail adds the Template at the end of the design. Dragging one
  drops it at the drop line, the same line components use. An empty Canvas just fills.
  Hovering shows a Preview button that opens the whole email in a pop-up.
- **Or from the start.** Creating a project offers a blank email or any Template.
- **Just Sections.** Once added, a Template is ordinary Sections. They can be moved,
  deleted, edited and mixed with Sections from components, in Layers and on the Canvas.
  Nothing on the Canvas remembers which Template they came from.
- **One undo step.** Undo removes the whole Template, and puts back any email-wide styles
  it set.
- **Email-wide styles.** On an empty Canvas, a Template also sets the project's background
  colour, button colour and Preview text. On a Canvas that already has Sections, the
  project keeps its own.
- **Made by the team.** Templates are HTML files in the backend, next to the component
  files, and reach the app through Library sync, like Component items.

## User Stories

### Finding a Template

1. As a designer, I want a Templates tab next to Components in the same panel, so that I
   find whole emails where I already find Sections.
2. As a designer, I want Templates grouped by purpose (Welcome, Newsletter, Product
   launch, Sale & promotion, Thank you & occasions, Event), so that I go straight to the
   kind of email I'm sending.
3. As a designer, I want each Template shown as a tall live thumbnail of the whole email,
   so that I see what I'll get before adding it.
4. As someone starting a new project, I want the panel to open on Templates when the
   design is empty, so that a finished starting point is the first thing I see.
5. As a returning designer, I want the panel to remember the tab I used last, so that it
   doesn't keep switching on me.
5a. As someone creating a project, I want to choose a blank email or a Template in one
    step, so that I start from something finished.
5b. As a designer, I want to see the whole email before I use it, without a button
    replacing the drag and click I already use for components.

### Adding a Template

6. As a designer, I want to click a Template to add it at the end of my design, like a
   component.
7. As a designer, I want to drag a Template to the drop line between Sections, so that I
   can put it exactly where I want.
8. As someone with an empty Canvas, I want a Template to simply fill it, with its
   background, button colour and Preview text.
9. As a designer with a design in progress, I want adding a Template to leave my
   project's background, button colour and Preview text alone.
10. As a designer, I want one undo to take the whole Template back out, so that trying
    one costs nothing.

### Working with it after

11. As a designer, I want a Template's Sections to behave exactly like Sections from
    components: selectable, editable, movable, deletable, in Layers and the edit panel.
12. As a designer, I want to move a component Section in between a Template's Sections,
    and a Template's Section in among mine, so that the two mix freely.
13. As a designer, I want a Template's Sections to keep working on mobile, so that I don't
    have to fix the layout for small screens.
14. As a designer, I want a Template's Sections to get Library upgrades like any other
    Section, keeping my edits.

### Making Templates (the team)

15. As a team member, I want to write a Template as one HTML file in component syntax,
    so that it's quick to make and review.
16. As a team member, I want Library sync to refuse a Template that would break in the
    app, so that a bad file never reaches users.
17. As a team member, I want a Template to follow its Component items when they change,
    so that I don't have to update every Template by hand.
18. As a team member, I want sync to refuse to remove a Component item a Template still
    uses, so that no Template breaks without warning.

## Implementation Decisions

### What a Template is

- **One file per Template:** `drawberry-backend/src/seeders/templates/<slug>.html`.
- **Template Sections:** the file is a list of
  `<section data-component-item="<component item name>">` blocks, one per Section, in
  order. Each holds the markup of the Component item it names, with the Template's own
  content.
- **A header comment** gives the Template's name, Category, order within its Category, and
  email-wide styles:

  ```html
  <!-- template: Welcome · category: Account · order: 1
       email: background #F4F1EC, button #1F3A5F, preview "Thanks for joining…" -->
  <section data-component-item="Banner 4"> …Banner 4's root element, own text… </section>
  <section data-component-item="Feature 1"> … </section>
  <section data-component-item="Footer 3"> … </section>
  ```

- **Same structure, own content.** A Template Section keeps its Component item's element
  tree: same elements, same ids, same order, same nesting. It may change text, images,
  links, colours, backgrounds, spacing and button colours.
- **A Template keeps its own fonts, corners and shadows.** Its Sections arrive exactly as
  saved, wherever they're added: starting a project, Replace design, an empty Canvas, or a
  design that already has Sections. The project's font and layout don't apply to them, as
  they do to a Library item. (Decided 2026-12-29; this replaces "fonts stay the
  component's defaults".)
- **New layouts go to the Component library first.** When changing an existing Component
  item isn't enough for the layout a Template needs (different columns, order or kinds of
  elements), the layout is added as a new Component item in the right Category first. The
  Template then names that item. There are no layouts that exist only inside a Template.
- **Content:** realistic copy that doesn't belong to any brand, and images hosted on the
  `drawberry` Cloudinary account, where the component images already are.

### Library sync for Templates

Library sync loads `src/seeders/templates/*.html` after it syncs the Component library. It
refuses the whole sync, naming the file and the Section, when a Template:

- names a Component item that doesn't exist, or one that's turned off;
- has a Section whose element tree differs from its Component item's (ids, tags, order,
  nesting);
- breaks the Flex layout rules (`docs/components/flex-layout-rules.md`);
- uses an image that isn't on `res.cloudinary.com/drawberry`;
- has a header comment missing its name or Category, or with an unknown Category.

**When a Component item changes,** sync rebuilds each Template Section that names it from
the new markup and keeps the Template's content. It uses the same merge as a Section
upgrade on a project (backend PR #12). The rebuilt Section must still pass the checks.

**Removing a Component item** a Template still uses makes the sync fail, and the message
lists those Templates.

These checks run in the same command as today's check (`library-cli.ts`), so the team can run them
before syncing.

### Data model (backend)

A new `templates` collection, managed only by Library sync:

```text
Template
  name           string, unique        "Welcome"
  slug           string, unique        "welcome" (the file name)
  category       string                one of TEMPLATE_CATEGORIES
  orderNum       number                order within the Category
  status         boolean               on/off, like Component items
  sections       [{ componentItem: Ref<ComponentItem>, html: string, json: any[] }]
  emailStyle     { backgroundColor?, buttonColor?, previewText? }
```

- `json` is made by the same converter Component items use, so a Template Section reaches
  the Canvas in exactly the shape a component Section does.
- `TEMPLATE_CATEGORIES` = Welcome, Newsletter, Product launch, Sale & promotion, Thank
  you & occasions, Event (in that order). `GET /templates` leaves out Categories with no
  Templates turned on.
- There's no Pro field. A plan field is added to Component items and Templates together,
  when it's needed.
- **API:** `GET /templates` returns the Templates that are turned on, grouped by
  Category and sorted by `orderNum`. It's read-only, available to every signed-in user,
  like the Component library.

### Adding a Template (frontend)

- A Template Section is added through the same `addProjectComponent` path a component
  uses. It's passed as the Component item with the Template Section's `html` and `json`
  in place of the item's, so it is linked to its Component item for upgrades, exactly
  like a component Section.
- **Click:** adds every Section at the end, in order, then scrolls to the first one, as
  component clicks do.
- **Drag:** `dragTemplateToCanvas` carries the Template the way `dragComponentItemToCanvas`
  carries a Component item. Dropping inserts its Sections, in order, at the drop line's
  index. The drop line looks the same as for components, with no label.
- **Empty Canvas:** when the design has no Sections, adding a Template also sets the
  project style's `backgroundColor`, `buttonColor` and `previewText` from `emailStyle`.
- **One undo step:** all the Section adds, and the style change when there is one, share
  one history group, so a single undo reverts them and a single redo replays them.
- Saving works as for components: the design is marked changed and saves as usual.

### Panel (frontend)

```text
<CanvasSidebarNavContent>
  <PanelTabs> Components | Templates        remembers the last tab (per user, local)
  <ComponentsContainer>                     unchanged
  <TemplatesContainer>                      new
    <TemplatesContainerList>                Categories, like ComponentsContainerList
    <TemplateItemsContainer>                the opened Category's Templates
      <TemplateItemsContainerListItem>      live thumbnail, click + drag, Preview button
    <TemplatePreviewModal>                  whole email, Add to Canvas, Back to templates
<ProjectsHeader>                            Search, on the Projects heading's row
<StartProjectCards>                         Start from scratch | Start from a template
  <TemplateGallery> (modal)                 Templates only, All templates + Categories;
                                            reuses the list item and TemplatePreviewModal
```

- **Thumbnails** are live HTML scaled to the list's width, like component previews. There
  are no stored images. Each thumbnail is the Template's Sections rendered in order on the
  Template's background. Thumbnails render when their Category is opened.
- **Opening tab:** a project with no Sections opens on Templates. Otherwise the panel opens
  on the last tab used.
- **Styles** reuse the Components panel's list, list-item and hover styles. Nothing new
  is designed beyond the tabs.
- **Vocabulary:** add **Template** (and **Template Section**) to `CONTEXT.md`.

### The first Templates

The user's 12 emails, converted to Template files. Brand names, products and photos
come out (the `brand-strip/` work). Any layout they need that the library lacks goes to
the Component library first (`figma-gaps.md`).

| Category | Templates |
| --- | --- |
| Welcome | Personal Welcome Letter |
| Newsletter | Monthly Newsletter Digest, Launch Recap Letter |
| Product launch | Video App Launch, Playful Product Launch, Sneaker Collab Drop |
| Sale & promotion | Holiday Sale Offer, Winter Essentials Promo, Creator Store Promo |
| Thank you & occasions | Thank You Surprise, Birthday Coupon |
| Event | World Tour Event Invite |

Images are uploaded to Cloudinary only with the user's go-ahead.

### Order of work

1. **Backend: model, converter, checks and sync** for Templates, tested with one Template
   (Welcome). PR into `dev`.
2. **Backend: the other seven Templates**, plus any new Component items they need. PR into
   `dev`. Library sync on the shared database only with the user's go-ahead.
3. **Frontend: both flyouts at 0.5 zoom (340px), tabs, Templates list, thumbnails,
   click and drag, Preview button and
   pop-up, empty Canvas styles, one undo step, Undo toast.** PR into `dev`.
4. **Frontend: Start a project and the Template gallery** (the two cards on All
   Projects, gallery of Templates only, project made from a Template).
   PR into `dev`.

## Testing Decisions

- **Backend (vitest):**
  - parsing the header comment;
  - every refusal listed under Library sync, one test each;
  - rebuilding a Template Section after its Component item changes keeps its text, images
    and colours;
  - removing a used Component item fails, naming the Template;
  - `GET /templates` groups, sorts and leaves out Templates that are turned off.
- **Frontend (jest):**
  - the tab opens on Templates for an empty design and remembers the last tab otherwise;
  - click appends Sections in order;
  - drop inserts at the index;
  - an empty Canvas gets the three styles and a non-empty one doesn't;
  - one undo removes every Section and restores the styles; one redo replays it;
  - added Sections carry their Component item link;
  - the Preview button opens the pop-up, and a click elsewhere on the card adds the
    Template;
  - Add to Canvas in the pop-up appends the Template and closes it; Esc closes it;
  - Replace design shows only on a Canvas with Sections; it leaves only the Template's
    Sections and styles, and one undo restores the old Sections and styles;
  - picking a Template in the Template gallery makes a project with its Sections and
    styles; Start from scratch makes an empty one.
- **In the app:**
  - add each of the eight Templates by click and by drag, to an empty Canvas and between
    Sections;
  - check Layers, the edit panel and mobile view on each;
  - undo and redo.

## Out of Scope

- Users saving their own designs as Templates, sharing them in a Workspace, or importing
  HTML.
- Grouping and ungrouping Sections on the Canvas.
- A preview that follows the Canvas's desktop or mobile view.
- Search, industry filters and Pro-only Templates.
- Applying the Brand kit to a Template as it's added (see Further Notes).

## Further Notes

- The Assistant spec (`.scratch/assistant/spec.md`) builds emails from Component items.
  Templates are good examples it could start from later. Nothing here depends on it.
- Brand kit: once it exists, adding a Template could swap in the Workspace's logo and
  colours. That's left for a follow-up, so the first version ships without depending on
  the Brand kit.
- Decisions came from a four-round grilling on 2026-12-20.
