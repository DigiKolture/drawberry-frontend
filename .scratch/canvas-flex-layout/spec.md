# Spec: Flex layout group (Container settings) in the canvas panel

Status: ready-for-agent

## Problem Statement

Most of the elements that shape an email design on the Canvas are Layout containers: they
arrange their child elements along one direction, with spacing and alignment between them.
Today a user can't change any of that from the panel. Direction, the space between items,
and how items line up are fixed by whichever component was dropped in, so a user who wants a
header's logo and links centred, a card stacked vertically on mobile, or a row of icons spread
edge to edge has no way to do it. The Layout tab only offers Visibility, and it doesn't appear
at all when the component's top element is selected, even though that element is very often a
Layout container. The only path to a different arrangement is picking a different component.

## Solution

When the focused element is a Layout container, the Layout tab shows a **Flex layout** group
under Visibility. It edits the container's Container settings with a compact control set
borrowed from Figma's auto layout, so it feels familiar to designers:

- **Direction**: a two-button toggle, → (side by side) or ↓ (stacked).
- **Gap**: a number field in PX for the space between items.
- **Alignment**: a 3×3 grid; clicking a square places the items there. The grid is drawn
  relative to the current direction, so the lit square always matches where the items sit on
  the Canvas.
- **Distribution**: a Packed / Space between toggle. In Space between the items spread edge to
  edge and the grid only sets the other axis.
- **Custom values**: when the container uses an arrangement the grid can't represent (for
  example items stretched to fill), the panel says so ("Custom: …") instead of pretending,
  and picking a square replaces it.

Every setting applies to the breakpoint being edited, so desktop and mobile can be arranged
differently (for example side by side on desktop, stacked on mobile). The group itself stays
fully usable at every panel width.

## User Stories

1. As a designer, I want a Flex layout group to appear when I select a Layout container, so that I can see how its children are arranged.
2. As a designer, I want the Flex layout group to appear even when I select a component's top element, so that I can arrange the component's outermost container.
3. As a designer, I want the Flex layout group to stay hidden for text, images, links and other elements that aren't Layout containers, so that the panel only offers controls that do something.
4. As a designer, I want the Flex layout group to sit in the Layout tab under Visibility, so that layout controls live in one place.
5. As a designer, I want the group to look like the rest of the panel (dark sections, small uppercase label, segmented toggles, PX fields), so that it feels like part of the product.
6. As a designer, I want to switch a container between side by side and stacked with one click, so that I can change its direction quickly.
7. As a designer, I want the direction toggle to show which direction is active, so that I know the current state at a glance.
8. As a designer, I want to type the space between items in pixels, so that I can set exact spacing.
9. As a designer, I want the gap field to accept only zero or positive whole numbers, so that I can't enter a value that breaks the layout.
10. As a designer, I want the gap field to show the container's current gap when I select it, so that I start from what's there.
11. As a designer, I want a 3×3 alignment grid, so that I can place items top/middle/bottom and left/centre/right in one click.
12. As a designer, I want the lit square on the grid to match where the items actually sit on the Canvas, so that the control and the design never disagree.
13. As a designer, I want the grid to follow the current direction, so that "left" on the grid always means left on the Canvas whether the container is side by side or stacked.
14. As a designer, I want the active square to show a small bar oriented along the direction, so that the grid hints at how items flow.
15. As a designer, I want to choose between packing items together and spreading them edge to edge, so that I can build rows like "logo left, links right".
16. As a designer, I want the grid to set only the other axis while Space between is on, and to light the whole matching line, so that it's clear what still applies.
17. As a designer, I want switching back from Space between to Packed to keep a sensible placement, so that items don't jump somewhere unexpected.
18. As a designer, I want switching direction to keep my alignment choices, so that flipping between side by side and stacked behaves like Figma.
19. As a designer, I want the panel to tell me when the container uses an arrangement the grid can't show (such as stretch, space-around or baseline), so that I'm not misled by an empty grid.
20. As a designer, I want clicking a grid square to replace such a custom value, so that I can take control of it.
21. As a designer, I want each control to show its CSS property name on hover, so that I can learn what it maps to.
22. As a designer, I want my changes to appear on the Canvas immediately, so that I can judge them visually.
23. As a designer, I want each change to be one undo step, so that undo and redo behave like every other panel control.
24. As a designer, I want undo and redo to update the Flex layout controls, so that the panel always reflects the current design.
25. As a designer, I want changes made while editing desktop to leave mobile untouched, and vice versa, so that I can arrange each breakpoint on its own.
26. As a designer, I want switching the Canvas between desktop and mobile to refresh the controls to that breakpoint's values, so that I always see what I'm editing.
27. As a designer, I want to keep components that already stack on mobile stacked on mobile when I change desktop alignment, so that I don't break the mobile design without noticing.
28. As a designer, I want the existing mobile-editing notice to remain when I'm on the mobile breakpoint, so that I know my edits are mobile-only.
29. As a designer, I want the Flex layout group to remain fully readable and clickable when the panel is narrow, so that values are never truncated and controls never overlap.
30. As a designer, I want the group's rows to wrap rather than squeeze when space runs out, so that each control keeps a usable size.
31. As a designer, I want my Container settings to be saved with the project, so that they're there when I come back.
32. As a designer, I want my exported email to look like the Canvas after I change a container's arrangement, so that what I design is what recipients get.
33. As a designer, I want selecting a different element to refresh the group to that element's values, so that I never edit the wrong container.
34. As a team member reading the code later, I want the panel to use the glossary's words (Layout container, Container settings), so that conversations and code match.

## Implementation Decisions

- **Scope**: Container settings only: direction, gap, alignment (main and cross axis) and
  distribution, for elements whose stored `display` is `flex` on the active breakpoint.
  Child settings, a display on/off switch and wrap are later work.
- **Data**: no schema or backend change. Every Layout container already stores
  `flex-direction`, `gap`, `justify-content` and `align-items` per breakpoint in its style map.
  The group reads and writes those four properties.
- **Per-breakpoint writes**: `justify-content` and `align-items` join `flex-direction` and `gap`
  in the panel's set of breakpoint-scoped styles, so all four write only the active breakpoint.
  Today `justify-content` and `align-items` are synced across breakpoints; that sync is removed
  for them. Existing projects already hold separate mobile values for these (parsed from the
  library's mobile CSS), so no migration is needed.
- **Write path**: all changes go through the panel's existing style-update path, which records
  one history entry per change and updates the focused element. No new write path.
- **Layout tab visibility**: the tab's show rule gains "the focused element is a Layout
  container", independent of the Visibility rule that hides Visibility for a component's first
  element. Visibility keeps its current rule; only the tab opens.
- **Placement**: a new Flex layout style component in the Layout tab, after Visibility, rendered
  for the focused element only, not repeated per child element like Spacing and Typography.
- **Layout of the group (variant A "Compact", chosen in the prototype)**:
  - Row 1: the direction pair (→ row, ↓ column) as a segmented control, then the Gap field
    taking the rest of the row (gap icon, number input, "PX" unit).
  - Row 2: the 3×3 alignment grid (about 84px square) beside a vertical Packed / Space between
    pair.
  - Below: a "Custom: <property>: <value>" line per value the controls can't represent.
  - Colours, radii and typography reuse the panel's existing tokens and classes (segmented
    head style, number input style, active blue `#1873CD`).
- **Responsive group**: the rows wrap when the panel is too narrow for their content (for
  example the alignment block and the distribution pair stack), and the gap value is never
  clipped. No fixed widths that depend on today's panel width.
- **Grid mapping (from the prototype)**: the grid is visual. Columns are horizontal positions
  and rows are vertical positions. In a row container, columns map to `justify-content` and rows to
  `align-items`; in a column container it's the other way round. Values written are
  `flex-start`, `center` and `flex-end`. The prototype's rules, trimmed:

  ```ts
  // from the prototype
  type Axis = "start" | "center" | "end";
  const cellToAxes = (col: Axis, row: Axis, direction: "row" | "column") =>
    direction === "row" ? { main: col, cross: row } : { main: row, cross: col };

  // reading: flex-start|start|left|top|normal -> start, center -> center,
  //          flex-end|end|right|bottom -> end, anything else -> custom
  // a cell is lit when cross matches align-items and, unless space-between,
  //   main matches justify-content (in space-between the whole cross line lights)
  // picking a cell writes align-items = cross, and justify-content = main unless space-between
  // Packed -> Space between: justify-content = space-between
  // Space between -> Packed: justify-content = previous main value, else flex-start
  ```
- **Direction change** keeps `justify-content` and `align-items` as they are (no remapping).
- **Gap** is written as `<n>px`, with `n` a whole number ≥ 0. A missing or `normal` gap
  reads as 0.
- **Undo/redo and selection**: the group re-reads its values when the focused element, its
  stored styles, or the breakpoint change, as other panel controls do.
- **Compile**: no change. Compile measures the Canvas, so any arrangement the Canvas renders
  should compile faithfully.

## Testing Decisions

- **What a good test is**: drive the panel the way a user does (click, type, switch breakpoint)
  and assert only on observable results: the values stored on the focused element per
  breakpoint, the history entries recorded, and what the group displays. No assertions on
  internal helpers or component state.
- **Seam 1: Flex layout group component test (Jest + @vue/test-utils)**. Mount the group with
  `@/store` faked, holding a focused Layout container's style map, the active breakpoint and a
  spy on dispatched history/update actions. Cover: visibility for flex vs non-flex elements;
  direction toggle; gap typing including invalid input; every grid square in both directions;
  Packed ↔ Space between and the lit line; custom values (stretch, space-around) and replacing
  them; per-breakpoint isolation (desktop edits leave mobile untouched and vice versa);
  breakpoint switch refreshing the controls; one history entry per change. Prior art:
  the breakpoint unit test that fakes `@/store` and runs real composables, and the other
  composable unit tests in the unit suite.
- **Seam 2: compile fidelity golden test (Playwright)**. Add Layout container cases to the
  existing golden suite: column with space-between, row with center and end alignment, and
  different gaps per breakpoint. They confirm the emitted tables reproduce the Canvas geometry.
  A failure here is filed as its own bug, not fixed inside this feature. Prior art: the
  existing desktop and stock fidelity golden tests.
- The Layout tab show rule is exercised through seam 1 (mount with a first-element Layout
  container) rather than tested on its own.
- Known pre-existing failure: the example unit test imports a missing component and already
  fails on `dev`; it's unrelated.

## Out of Scope

- Child settings: grow/shrink, fixed or fill width, order, a child's own alignment.
- Turning flex on or off for an element (a display switch).
- Wrap. The backend stores `flex-flow` rather than `flex-wrap`, so wrap isn't reliably stored
  today; it comes with Child settings.
- A gap slider, separate row/column gaps and units other than px.
- Stretch or other non-grid alignment as a first-class control (shown as Custom only).
- Any change to Compile, Chrome or Export.
- A live mini-diagram of the children (prototype variant B) and plain-English captions
  (variant C).
- The Size tab shown in the Figma panel designs.

## Further Notes

- Glossary terms used: Layout container, Container settings, Child settings (in CONTEXT.md).
- The prototype with all three variants is commit `fdb83db` on
  `feat/canvas-flex-layout-attempt-2`; it was removed again in `8986fa5`. Variant A was chosen.
- Design reference: the Figma "Some components" section of the inboxx-app file holds the panel's
  visual language (it has no flex design itself).
- Next goal after this ships: Child settings, together with the display switch and wrap.
