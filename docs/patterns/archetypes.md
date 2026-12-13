# Archetypes (pattern)

Most Ora components fall into one of a few **archetypes**: groups of
components with the same role, and so the same styling concerns. Classify
a new component first, and most of its API follows: whether it reads the
theme scale,
which variants it offers, its radius tier, whether it propagates context.

**Mostly direction.** Most of this page describes the current code, not
rules. A component may deviate when its needs demand it; when it does on
purpose, note it here (small exceptions) or in an ADR (anything that
changes the rule). The reference file for each archetype is the source
of truth: read it before copying anything from this page.

**Checked rules.** `pnpm --filter www check:conventions` runs in the
pre-commit hook and in CI. It fails when a component breaks one of these:

- [Data attributes](#data-attributes): every exported component sets
  `data-slot`. A component that only provides context and renders no
  element of its own is exempt. The other data attributes are not
  checked.
- [Docs page, playground entry and install file](#docs-page-playground-entry-and-install-file):
  each component has all three.
- [Theme](#theme): classes use the role scales. A colour name from
  before [ADR-0014](../adr/0014-twelve-step-scales.md) (`bg-solid`,
  `bg-neutral-a200`), a hue name (`bg-blue-9`, `bg-gray-9`), and text in
  steps 2 to 5 each fail. The old-name rule is temporary and goes once no open branch
  uses the old names.

Known breaks are listed in `apps/www/scripts/conventions-baseline.json`.
That list only shrinks: fixing a break fails the check until its entry is
deleted.

Related: [Group](group.md), [Item](item.md),
[ADR-0010 radius tiers](../adr/0010-radius-tiers-by-role.md),
[ADR-0011 styling API](../adr/0011-component-styling-api.md),
[ADR-0007 prop taxonomy](../adr/0007-component-prop-taxonomy.md),
[ADR-0014 twelve-step scales](../adr/0014-twelve-step-scales.md).

## At a glance

| Archetype         | Built                                                                         | To build (Base UI)     | Theme                                                                       | Variant                                                                                                                                | Radius                                                                                                                                                                  | Reference          |
| ----------------- | ----------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Action            | button, toggle, link                                                          | —                      | theme scale (Toggle: pressed only)                                          | `solid \| outline \| surface \| soft \| ghost` (+`on-solid` for Toggle in a filled container; Link has none, only `underline`)         | dynamic (Link: fixed `xs`)                                                                                                                                              | `button.tsx`       |
| Selection control | checkbox, radio-group, switch                                                 | Slider                 | theme scale, checked state only (Checkbox; Switch and RadioGroup stay gray) | `solid \| surface` (Checkbox, RadioGroupItem; Switch has none)                                                                         | intrinsic: full (radio, switch) or `sm` (checkbox)                                                                                                                      | `checkbox.tsx`     |
| Text field        | input, textarea, input-group, number-field                                    | OTP field              | none                                                                        | `surface \| outline \| soft` (InputGroup has none; its addon variant is declared but not wired)                                        | dynamic (Input, InputGroup); clamped `md` (Textarea, see exceptions)                                                                                                    | `input.tsx`        |
| List popup        | select, dropdown-menu, autocomplete, combobox, context-menu, menubar          | —                      | theme scale on the popup                                                    | `soft \| solid`                                                                                                                        | container `md`, items concentric                                                                                                                                        | `select.tsx`       |
| Plain overlay     | dialog, alert-dialog, drawer, tooltip, popover, preview-card, navigation-menu | —                      | none                                                                        | none                                                                                                                                   | fixed, no `size` prop: `lg` (Dialog, AlertDialog), `rounded-t-xl` (Drawer), `md` (Tooltip, Popover, PreviewCard, NavigationMenu popup)                                  | `dialog.tsx`       |
| Group             | toggle-group, checkbox-group, button-group, avatar-group, toolbar             | Fieldset               | through their items (Toggle, Checkbox); others none                         | ToggleGroup (`itemVariant`), CheckboxGroup (`variant`) via context; others none                                                        | ToggleGroup: container dynamic, items concentric; others see Context propagation                                                                                        | `toggle-group.tsx` |
| Disclosure        | accordion, collapsible, tabs                                                  | —                      | none                                                                        | Accordion item: `underline \| soft`, plus a root `bordered` boolean. Collapsible root: `underline \| soft`. Tabs list: `soft \| solid` | clamped `md` (bordered Accordion, TabsSurface); Tabs triggers `sm`, Accordion triggers square with outer corners concentric to the root; Collapsible has no root radius | `accordion.tsx`    |
| Status / display  | badge, avatar, kbd                                                            | Meter, Progress, Toast | theme scale (Badge, Avatar). Kbd: none                                      | Badge `solid \| soft \| outline \| surface`, Kbd `ghost \| soft \| surface`, Avatar none                                               | varies (badge formula, avatar full, kbd `sm`)                                                                                                                           | `badge.tsx`        |
| Layout            | separator, scroll-area, label, form, box, flex, grid, center                  | —                      | none                                                                        | none                                                                                                                                   | none                                                                                                                                                                    | `separator.tsx`    |

### Outside the archetype model

Three registry components fit no archetype, and that is fine.

- **sidebar**: an app-shell layout part. It has no Base UI primitive, no variant or accent, and only its items are rounded (`md`). Its context carries only `collapsed` state.
- **sonner**: a wrapper around the `sonner` library, not Base UI. It follows `next-themes` and reads `--radius` for the toast radius. Toast is on the Status / display to-build list instead.
- **visually-hidden**: a screen-reader-only `span` utility. It has no appearance concerns.

## Classifying a new component

Use Base UI's anatomy for the component (from
`https://base-ui.com/llms.txt`) as the signal:

- Single pressable element, no popup → **Action**.
- `Root` + `Indicator`/`Thumb`, holds a checked or numeric value →
  **Selection control**.
- Wraps a native text input, integrates with `Field` → **Text field**.
- `Trigger` + `Portal` + `Positioner` + `Popup` + `Item`s →
  **List popup**.
- `Trigger` + `Portal` + `Popup` with free-form content (title,
  description, actions) → **Plain overlay**.
- Holds several sibling controls and coordinates them → **Group**.
- `Trigger` + `Panel` that shows and hides inline → **Disclosure**.
- Displays a value or state, not interactive → **Status / display**.
- No Base UI primitive, arranges other elements → **Layout**.

If it fits two archetypes (e.g. Toolbar is a Group of Actions), take the
concerns of the outer one for the container and the inner one for the
parts. If it fits none, say so and ask.

## Concerns by archetype

### Theme

Components take no `theme` prop. A themed component builds its colours
from the `theme` scale, and the consumer picks a role with `data-theme`
on the component or any ancestor:

```tsx
<Button data-theme="destructive">Delete</Button>
<section data-theme="success">...</section>
```

The root theme is `neutral`, so an untouched page is neutral. The roles are
`neutral`, `accent`, `success`, `warning` and `destructive`. Each is also a
fixed scale that ignores `data-theme` (see
[ADR-0014](../adr/0014-twelve-step-scales.md)).

- Actions, selection controls, list popups and status displays read
  `theme-*`.
- Text fields, overlays, disclosures and layout read `neutral-*` only. Text
  fields show errors through the invalid state, which reads
  `destructive-*`.
- Colour that must not follow the theme (a delete confirmation) reads
  `neutral-*` or `destructive-*` directly. A project can rename the other
  roles in `registry/theme/scales.config.json`, so components never read
  them by name. The `renamable-role` conventions rule checks this.

**Active state only.** Toggle uses the theme only while pressed, and
Checkbox only while checked or indeterminate, so the idle state stays
neutral. A slider track will do the same.

**Portaled popups.** `data-theme` reaches a popup only through the DOM,
and a popup renders in a portal outside its trigger's tree. Set
`data-theme` on the popup's `Content`. Menus pass the theme of their
`Content` on to their submenus through context, and Menubar passes its
root `data-theme` to each menu's `Content`.

### Variant

Pick from the existing vocabulary rather than inventing names:
`solid`, `soft`, `surface`, `outline`, `ghost`. Most components use 2–5.
List popups currently use `soft | solid`; text fields
`surface | outline | soft`.

### Radius

See [ADR-0010](../adr/0010-radius-tiers-by-role.md). Defaults per
archetype are in the table above.

Known exceptions (eye test over rule):

- **Textarea**: clamped `md`, not dynamic like Input. It is usually tall
  enough that a high `--radius` makes it a blob.
- **Badge**: custom `min()`/`max()` formula so it stays pill-like at low
  radii.
- **Link**: fixed `rounded-xs`.
- **Plain overlays**: no `size` prop, so the radius is fixed. Dialog and
  AlertDialog use `rounded-lg`, Drawer uses `rounded-t-xl` (top corners
  only), Tooltip, Popover and PreviewCard use `rounded-md`. NavigationMenu's
  popup is `rounded-md` too, and its links are `rounded-sm`.
- **ButtonGroup**: no container radius. Items keep their own dynamic
  radius and only the inner corners square off.
- **Toolbar**: no root radius. ToolbarButton and ToolbarLink are pills
  (`rounded-4xl`).

When a new component is a large surface in an archetype that defaults to
dynamic, flag it for an eye test instead of assuming.

### Density

Containers whose items sit inside padding expose
`density?: 'none' | 'compact' | 'comfortable'` (default `comfortable`).
It controls the container padding, and the concentric item radius
follows. Seen on Select and ToggleGroup only (checked against every
`registry/ui` file). Candidates: other list popups,
Toolbar.

### Context propagation

List popups, Tabs and some Groups pass appearance from the root to
parts that are portaled or nested, so users set it once:

```tsx
const SelectContext = React.createContext<SelectContextValue>({ ... });
```

**Local props win**: `const variant = props.variant ?? context.variant`.

What each Group does today:

| Group         | Context                                               | Container radius                                 | Item radius                                |
| ------------- | ----------------------------------------------------- | ------------------------------------------------ | ------------------------------------------ |
| ToggleGroup   | yes: `itemVariant`, `size`, `attached`, `orientation` | dynamic, except variant `none` (no radius)       | concentric via `--item-radius` and density |
| CheckboxGroup | yes: `variant`                                        | none (plain flex column)                         | Checkbox's own `sm`                        |
| ButtonGroup   | none                                                  | none, inner corners of attached items square off | each Button's own dynamic radius           |
| AvatarGroup   | none                                                  | none (overlapping stack)                         | Avatar's own full radius                   |
| Toolbar       | none                                                  | none                                             | pills (`rounded-4xl`), not concentric      |

ToggleGroup and CheckboxGroup match the pattern. ButtonGroup,
AvatarGroup and Toolbar are exceptions. They are layout shells.

Only propagate appearance (variant, size, density, and the theme where a portal cuts the DOM) and structure
(orientation, attached). Behaviour stays with Base UI.

### Data attributes

Every exported component sets `data-slot`: `"<component>"` on the root
(`data-slot="button"`) and `"<component>-<part>"` on the other parts
(`data-slot="select-trigger"`). Parts also reflect their appearance and
structure as `data-variant`, `data-size`, `data-orientation`,
`data-density`, `data-attached` where they apply, so outside CSS can
target them.

### Docs page, playground entry and install file

Every `registry/ui` component ships with three files beside it:

- a docs page at `docs/content/components/<name>.mdx`
  (`pnpm --filter www scaffold component <name> ...` creates it for a new
  component; `scaffold docs` creates the page and its previews for an existing one),
- a playground entry at `playground/entries/<name>.tsx`,
- a published install file at `public/r/<name>.json`
  (`scaffold component` writes it; `pnpm --filter www build:registry`
  rebuilds all of them).

### Field integration

Text fields and selection controls should work inside Base UI's `Field`
and show the invalid state via `aria-invalid` (currently styled with
`aria-invalid:border-destructive-700`; see `input.tsx`).

### Overlays reuse Button

Plain overlays don't style their own close or action buttons; they
render Ora's `Button` (see `alert-dialog.tsx`).

## Open questions

- Toast's colour surface (`data-theme` vs a `type` prop) is undecided.
