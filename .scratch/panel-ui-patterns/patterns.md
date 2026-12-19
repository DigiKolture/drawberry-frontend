# Panel UI patterns from the Flex layout redesign

Status: in progress — items 1–8 and the review pass applied on `design/panel-ui-patterns`; 9 and 10 wait (see below)

The Flex layout group (`FlexLayoutStyle.vue`, `flex-layout.css`) was redesigned to feel like
Figma's Auto layout. Some of what it introduced is specific to flex; the items below are
patterns the rest of the edit panel should share. Each lists where it lives today and what
applying it app-wide means.

## Applied (branch `design/panel-ui-patterns`, stacked on the Flex layout branch)

- **1 grey-15:** section titles, hints, tab labels and colour-picker labels.
- **2 + 3 `BaseNumberField`** (`src/components/canvas/panel/BaseNumberField.vue`): drag the icon
  (Shift ×10), type, or ↑/↓ (Shift ×10); clamped; faint unit; faint 0 when empty. It replaces
  `BaseSlider`/`BaseSliderIcon` (deleted with `slider.css`) in corner radius, padding, the four
  shadow values and border width, and the plain inputs in size, line height, letter spacing and
  margin top/bottom. A drag is one undo step: those styles are in the history's merge list.
- **4 `BaseSegmentedControl`** (`BaseSegmentedControl.vue`): text align, horizontal and vertical
  align, Display, and the Flex layout direction.
- **5 + 6:** `.panel__tip` tooltips and the keyboard focus ring moved to
  `src/assets/css/pages/canvas/panel/controls.css`; every segmented option and number field
  has a plain-language name and tooltip.
- **7:** selects, number inputs, colour rows, text inputs, media upload and style tabs are 28px;
  section gaps are 8px.
- **8:** `PanelStyle` shows the Mobile badge on its own for any style in
  `BREAKPOINT_SCOPED_STYLES` (or with `breakpoint-scoped`); in half-width rows it's a blue dot.

### Review pass (Figma file `fHDEnfEC4JrvxAUgbaWDZI`)

- **Tooltip:** `v-tooltip` directive (`src/composables/tooltip.ts`) + one `BaseTooltip`
  teleported to `body`, so it's never clipped by the panel's scroll area. Shows after 400ms on
  hover or keyboard focus, hides on leave, press or Escape, sets `aria-describedby`, flips above
  near the bottom edge. Replaces `.panel__tip` / `data-tooltip` and `.tooltip-wrapper`. Copy is
  one or two words ("Gap", "Mobile only", "Pick color").
- **Tabs** (node 3967-10981): `BaseSegmentedControl` takes `display` (icon, text, both) and
  `size` (default 32px, small 28px). Display and Flex direction use small. Text tabs get a
  tooltip only when one adds something. Locked options use `aria-disabled`, so they still
  explain themselves on hover ("Wrap (soon)", "No margin here").
- **Spacing** (nodes 3965-11431, 6642-12636, 6642-12635): `SpacingStyle.vue` replaces
  PaddingStyle and Margin top/bottom. Inner = padding, Outer = top and bottom margin (left and
  right locked). Pick a side in the box, or the middle for all sides, then drag the icon, the
  slider (0–100) or type (up to 400). Both tabs always show; the one the element lacks is
  locked. Outer "all sides" is one undo step.
- **Slider rows** (Effects node 6643-12641): icon · slider · 56px value box (fits "-200").
  `BaseNumberField` takes `slider`, `slider-min` and `slider-max`: the slider covers the usual
  range, typing goes to `min`/`max`, and a typed value past the slider's end stretches it (held
  still while dragging). A range crossing 0 gets a tick there. Used by Spacing (0–100, type to
  400), Shadow (offsets and spread −20–20, type to ±200/±100; blur 0–50, type to 200) and
  border width (0–20, type to 40). Shadow drops its grey card, as in the design.
- **Hex colour row** (node 3968-11594): `HEX` label, typed hex value (#RRGGBB, RRGGBB or #RGB;
  keeps alpha; reverts bad input), swatch opens the picker.
- **Hide rule:** the Layout group's visibility check now matches its field. Card corner radius
  and shadow show at their baseline values (fixed in `32c3719`). Font weights show names
  (`89bde48`).

Not done: 9 (no second field needs an option menu yet) and 10 (padding/margin preview belongs to
the spacing conversation). `helpers/tooltip.css` is still used outside the panel, so it stays.

## Patterns to roll out

### 1. Readable secondary text token — `--color-grey-15: #b4bcc8`
- **Now:** added to `src/assets/css/base.css`; used only by the Flex layout group.
- **Why:** `--color-grey-20` (#848f9f) is used for labels, inactive icons and hints across the
  panel. On `grey-40` it's about 3.6:1, on `grey-30` about 2.8:1 — below the 4.5:1 that 11–12px
  text needs. `grey-15` reaches 6.1:1 and 4.7:1.
- **Apply:** use `grey-15` for secondary text and inactive icons on panel surfaces. Keep
  `grey-20` only for deliberately faint marks (units, disabled states).
- **Where:** `panel.css` (`.panel__style__head h5`, `.number__row__style span`,
  `.spacing__style__description`, `.align__style` icons, `.base__icons__style`), every
  `#848F9F` literal in `src/assets/css/pages/canvas/`.

### 2. Faint unit suffix
- **Now:** `.flex__layout__unit` — the unit sits right after the number, in `grey-20`, 10px.
- **Apply:** number fields that show a unit (font size, line height, letter spacing, padding,
  margins, border radius) put the unit straight after the value instead of at the far edge.
- **Where:** `.number__row__style`, `BaseSlider` / `BaseSliderIcon`, `PaddingStyle.vue`.

### 3. Scrubbable number fields
- **Now:** the gap field — drag its icon left/right to change the value (Shift = ×10), ↑/↓ to
  nudge by 1 (Shift = ×10), typed values clamp and round. The value previews live on the
  Canvas while dragging and is committed as **one** undo step on release.
- **Apply:** extract a shared `BaseNumberField` (icon handle + input + faint unit) and use it
  for every numeric style. This is the single biggest usability gain for designers.
- **Where:** `FlexLayoutStyle.vue` (`startDrag` / `moveDrag` / `endDrag`, `nudgeGap`) is the
  reference implementation; `layout-preview.ts` (`previewStyles` / `clearStylePreview`) is the
  live-preview half and is not flex-specific.

### 4. Segmented icon control
- **Now:** `.flex__layout__direction` — icon buttons in a 28px track, `aria-pressed`, a
  disabled option for "coming soon".
- **Apply:** one shared segmented control for every pick-one setting.
- **Where:** `TextAlignStyle.vue` (`.align__style`), `VisibilityStyle.vue` /
  `.base__icons__style`, `HorizontalAlignStyle.vue`, `VerticalAlignStyle.vue`.

### 5. Plain-language tooltips — `.panel__tip` + `data-tooltip`
- **Now:** in `flex-layout.css`. Shows on hover after 0.4s or on keyboard focus; hidden while
  its menu is open or a drag is running. Replaces developer text like
  `title="flex-direction: row"`.
- **Apply:** move `.panel__tip` to `panel.css` and give every icon-only panel control a
  tooltip in designer words ("Align left", "Hide on mobile"). The older
  `helpers/tooltip.css` (wrapper + span, no delay, no keyboard) can then be retired.
- **Where:** all icon-only buttons in the panel (visibility, text align, shadow, border).

### 6. Keyboard focus ring
- **Now:** `:focus-visible` → 2px `--color-brand-blue` outline, 1px offset; a field shows it
  while its input has focus. Mouse clicks don't show it.
- **Apply:** one panel-wide rule. Today most panel buttons have no visible focus at all, and
  `form.css` removes the outline from inputs.
- **Where:** `panel.css`; review `form.css` `input:focus-visible { outline: none }`.

### 7. 28px controls on an 8px rhythm
- **Now:** every Flex layout control is 28px tall with 8px between rows and columns.
- **Apply:** panel controls are 40px today, which makes the panel long and heavy. Move them
  to 28px (Figma's density) and 8px gaps. Do this with patterns 3 and 4 so each control is
  resized once.
- **Where:** `.border__radius__style`, `.color__style__container`, `.input__style__text`,
  `.content__style__media__upload` (all 40px).

### 8. Section badge — `PanelStyle` `#badge` slot + `.panel__style__badge`
- **Now:** `PanelStyle.vue` has a `badge` slot beside the title; Flex layout uses it to say
  **Mobile** when the mobile breakpoint is being edited.
- **Apply:** every section whose values are saved per breakpoint shows the badge (padding,
  margins, font size, line height, letter spacing, font weight — see
  `BREAKPOINT_SCOPED_STYLES`). Shared styles show nothing.

### 9. Option menu on a field
- **Now:** the gap field's chevron opens a small menu (`.flex__layout__menu`) of
  `menuitemradio` items with a title and a one-line explanation; closes on pick, outside click
  or Escape.
- **Apply:** a shared `BaseFieldMenu` for fields that have a mode as well as a value (e.g.
  font size Fixed/Auto later, line height Auto, padding Same/Separate).

### 10. Live Canvas preview
- **Now:** `layout-preview.ts` + `WorkspaceLayoutPreview.vue`. Hovering an alignment square
  previews it on the Canvas; hovering/focusing/dragging the gap marks the gaps with striped
  strips. Previews never touch stored data and are cleared before a change is committed.
- **Apply:** any control whose result is hard to imagine (padding, margins, gap, alignment)
  previews on hover. The strip overlay generalises to padding and margins.
- **Decided:** strips are orange (`--color-brand-orange`); the testing strip was removed.

## Not patterns (flex-specific)

- The alignment grid with direction-aware bars.
- Auto gap = space-between.
- The Vertical / Horizontal / Wrap order and icons.

## Still open from the redesign

- Spacing: padding (and possibly margins) to merge into the layout section — to be discussed.
- Wrap: shown disabled ("coming soon").
- Backend: saved histories drop undo `group`s because the backend validator rejects unknown
  keys (`historiesForSave`). If the backend should keep grouping, allow `group` in
  `project.validator.ts`.
