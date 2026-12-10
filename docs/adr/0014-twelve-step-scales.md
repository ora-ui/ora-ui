# ADR-0014: 12-step scales as the colour contract

## Status

Accepted — 2026-12-10. Supersedes [ADR-0008](0008-interim-role-layer-for-tokens.md)
and [ADR-0009](0009-token-architecture.md). Replaces the theming section of
[ADR-0011](0011-component-styling-api.md).

## Context

ADR-0008 and ADR-0009 put a semantic layer between components and colour:
about 30 role tokens (`--ui`, `--ui-subtle`, `--interactive`,
`--interactive-strong`, `--fill`, `--solid-interactive`, `--line-ui`,
`--border-subtle` and so on), retargeted per theme by `[data-theme]` blocks.
Components picked a theme with a `theme` prop, which 13 components take
today.

That layer never settled. We designed role names before seeing how
components use them, so each round invented a meaning that components then
had to squeeze into. Roles went unused or got deprecated in place, and
components still reached past them with opacity modifiers and raw scale
steps. The goal behind the layer, a contract any theming philosophy could
fill, was also the cause. Aiming that wide kept Ora from being
opinionated, and the token system stalled.

The scales underneath had their own problem. Gray has 11 steps named 50 to
950, and the steps carry no fixed meaning. In light mode it drops from
`gray-900` (lightness 0.556) straight to `gray-950` (0.244), so there is no
step for low-contrast text between them.

A prototype (Button, Input and Link, current against 12-step, light and
dark, three accents) showed the 12-step version reads as well as today's.
Contrast matched current (white on blue 9 is 3.26 in both). Focus rings
matched exactly in dark and came out slightly darker in light.

## Decision

Components read 12-step scales directly. The scale is the contract, and
each component decides how to use the steps.

### The steps

Every scale has steps 1 to 12, plus see-through versions a1 to a12, in
light and dark. The step meanings follow Radix Colors:

| Steps | Use                                     |
| ----- | --------------------------------------- |
| 1–2   | App and subtle backgrounds              |
| 3–5   | Component fills: rest, hover, press     |
| 6–8   | Borders: subtle, default, strong; focus |
| 9–10  | Solid fill and its hover                |
| 11–12 | Text: low contrast, high contrast       |

Alpha steps are for fills and borders that sit on any surface. A soft
button is `bg-accent-a3 hover:bg-accent-a4 active:bg-accent-a5`. A link
underline is `decoration-accent-a6 hover:decoration-accent-a11`.

The meanings are a default, not a rule. A component may skip a step (a
button that presses by scaling instead of darkening uses 3 and 4 only) or
use one off its row when the eye test says so. Every variant of a component
responds the same way by default. Hover goes one step up, and press one more.
Press-by-scale is a behaviour choice and belongs to a later decision.

### Our own scales, Radix's structure

We use Radix's step structure, not Radix Colors. Each scale is generated
from one seed colour by our ramp pipeline (a port of the Radix custom
palette generator), so the hues stay ours and a new hue costs one seed.
Generated scales are committed to the theme, with the generator beside
them.

### Role scales and retargeting

Components write role scales, never hue names: `gray`, `accent`,
`success`, `warning` and `destructive`. `bg-accent-9`, never `bg-blue-9`.

A data attribute on any ancestor retargets a role scale. `data-accent="red"`
points `accent-1` to `accent-12` and `a1` to `a12` at red for everything
inside it. Components take no `theme` prop and need no context to follow
the theme. They copy and paste through the shadcn registry with nothing to
wire up.

Parts that should stay neutral read `gray` directly. Input is gray in every
theme, so a red section doesn't produce red text fields.

Dark mode lives at the scale layer. `.dark` swaps the hue scales, and the
role scales follow.

### The values that aren't steps

A few values are not one step, and stay as named tokens:

- `accent-contrast`: text on step 9, white or near-black depending on the
  hue.
- `background` and `panel`: the page and raised overlays (popovers,
  dialogs).
- Focus rings use step 8. Buttons draw a 2px outline with no offset, except
  solid, which offsets 2px. Inputs draw 3px of gray 8 at 50%.

Radius stays as in [ADR-0010](0010-radius-tiers-by-role.md).

### High contrast

`data-contrast="high"` on any ancestor maps step 9 to 12, step 10 to a mix of
12 and 11, and `accent-contrast` to step 1. A gray solid then goes
near-black in light mode and near-white in dark, as today's gray buttons
do. Every scale, gray included, defaults to step 9. The high-contrast look
is documented, not forced.

## Alternatives considered

### Keep the semantic layer

ADR-0008 rejected 12 steps as the contract because some theming approaches
don't ramp on lightness (neon game UI, brutalist themes with no hover
colour). We now choose to be opinionated. Ora ships lightness ramps, and a
theme that wants something else restyles components. One switch that
restyled every hover is the trade we give up, and per-component styling is
what we wanted.

ADR-0009 rejected direct scale use because `bg-gray-a3` hides intent and
forces theme awareness into components. Step meanings fit on one page and
become second nature quickly, and a convention check catches misuse that a
reader would miss. Role scales plus ancestor retargeting remove the theme
awareness.

### Radix Colors as is

Rejected. It would stop us maintaining scales, but ties our hues to
Radix's set and a dependency. Our pipeline produces the same structure from
any seed.

### Keep the `theme` prop

Rejected. Threading a prop through every themed part, and through context
for portaled ones, was overhead for authors and for anyone copying a
component. The ancestor attribute themes a whole region at once.

## Consequences

- Every component's classes change. The old role names go in one wave, not
  a gradual migration.
- The step table becomes required reading. The docs carry it, and
  convention checks enforce it so agents can't drift without reading it.
- The `theme` prop leaves 13 components, along with the context code that
  passes it to portaled parts.
- Light gray 11 is darker than today's `gray-900` (lightness 0.478 against
  0.556). Placeholder contrast drops slightly in light mode (4.06
  against 4.31) and is still above 4.

## Followups

- Decide what `accent` points to at the root. Components default to gray
  today.
- Review soft, outline, ghost and link text under high contrast. The
  prototype maps them to step 12. Whether only the solid should change is
  still open.
- Codemod each old role to a default step, then review each component on
  the specimen sheet.
- Convention check that fails on any old role name, on hue names in
  components, and on text set in steps 1 to 5.
- Move the ramp generator into the repo.
