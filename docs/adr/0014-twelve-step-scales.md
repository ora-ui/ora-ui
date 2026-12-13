# ADR-0014: 12-step scales as the colour contract

## Status

Accepted on 2026-12-10. Supersedes [ADR-0008](0008-interim-role-layer-for-tokens.md)
and [ADR-0009](0009-token-architecture.md). Replaces the theming section of
[ADR-0011](0011-component-styling-api.md). Amended by
[ADR-0015](0015-roles-are-named-for-their-job.md): the `gray` role is now
`neutral`, and the hue scales drop the `scale-` prefix.

## Context

ADR-0008 and ADR-0009 put a semantic layer between components and colour.
The layer has about 30 role tokens, such as `--ui`, `--interactive-strong`,
`--solid-interactive` and `--line-ui`, and `[data-theme]` blocks retarget
them per theme. Components pick a theme with a `theme` prop.

That layer never settled. We designed role names before we saw how
components use them, so each round invented a meaning that components then
had to squeeze into. Some roles went unused, others were deprecated in
place, and components still reached past them with opacity modifiers and
raw scale steps. The goal behind the layer was a contract that any theming
approach could fill. That goal is also why the layer stalled. Aiming that
wide kept Ora from taking a position.

The scales under the layer had their own problem. Gray has 11 steps named
50 to 950, and no step has a fixed job. In light mode, gray drops from
`gray-900` (lightness 0.556) straight to `gray-950` (0.244), which leaves
no step for low-contrast text.

We built a throwaway prototype of Button, Input and Link. It shows today's
version beside a 12-step version, in light and dark, across three accents.
The 12-step version reads as well as today's. Contrast matches (white on
blue 9 is 3.26 in both). Focus rings match exactly in dark and come out
slightly darker in light.

## Decision

Components read 12-step scales directly. The scale is the contract, and
each component decides how to use the steps.

### Each step has a job

Every scale has steps 1 to 12 and alpha steps a1 to a12, in light and dark.
The jobs follow Radix Colors:

| Steps | Job                                             |
| ----- | ----------------------------------------------- |
| 1–2   | App and subtle backgrounds                      |
| 3–5   | Component fills at rest, hover, and press       |
| 6–8   | Borders (subtle, default, and strong) and focus |
| 9–10  | Solid fill and its hover                        |
| 11–12 | Low-contrast and high-contrast text             |

Alpha steps are for fills and borders that sit on any surface. A soft
button uses `bg-theme-a3 hover:bg-theme-a4 active:bg-theme-a5`. A link
underline uses `decoration-theme-a6 hover:decoration-theme-a11`.

The jobs are a default, not a rule. A component may skip a step. For
example, a button that presses by scaling down instead of darkening uses
steps 3 and 4 only. A component may also use a step outside its row when
that looks better.

By default, every variant of a component responds the same way. Hover moves
one step up, and press moves one more. Pressing by scale is a behaviour
choice for a later decision.

### We generate our own scales in Radix's structure

We use Radix's step structure, not Radix Colors. Our ramp pipeline, a port
of the Radix custom palette generator, builds each scale from one seed
colour. The hues stay ours, and a new hue costs one seed. We commit the
generated scales and the generator that makes them.

### An ancestor attribute picks the role

Ora enters a project already configured. The project picks its roles and
their hues once, in `registry/theme/scales.config.json`, and the components
never name a hue. The default config has five fixed role scales: `gray`,
`accent`, `success`, `warning`, and `destructive`. `accent` is the
project's brand hue, blue by default. A project can rename `accent`,
`success`, and `warning` or add roles. `gray` and `destructive` keep their
names, because components read them directly.

Components that follow the theme write a sixth scale, `theme`. A button
writes `bg-theme-9`, never `bg-accent-9` and never `bg-blue-9`.

A data attribute on any ancestor points `theme` at a role. With
`data-theme="destructive"`, every `theme` step, solid and alpha, reads the
`destructive` scale for everything inside that element. The values are the
role names: `gray`, `accent`, `success`, `warning`, and `destructive`.
Components take no `theme` prop and need no context to follow the theme.
They copy and paste through the shadcn registry with nothing to wire up.

At the root, `theme` points at gray. Neutral is always the default, and a
colour appears only where an ancestor sets one.

`theme` and the fixed roles are separate scales so that a component can opt
out of the theme. A part that must keep its colour inside a red section
reads a fixed role. Input reads `gray`, so a destructive section doesn't
produce red text fields. Components read only `gray` and `destructive` by
name, and the `renamable-role` conventions rule enforces it, so renaming a
role changes only the generated CSS.

Dark mode lives at the hue layer. `.dark` swaps the hue scales, and the
role scales follow at the root
(see [ADR-0015](0015-roles-are-named-for-their-job.md)).

### A few values stay named tokens

Some values are not a single step, so they keep names:

- `theme-contrast` is the text colour on step 9. It is white or
  near-black, depending on the hue. Every role scale has one.
- `background` is the page. `panel` is raised overlays, such as popovers
  and dialogs.

Focus rings use step 8 and keep today's shapes. Buttons draw a 2px outline
with no offset, except solid buttons, which offset it by 2px. Inputs draw a
3px outline in gray 8 at 50% opacity.

Radius stays as [ADR-0010](0010-radius-tiers-by-role.md) sets it.

### High contrast is opt-in, except for gray

`data-contrast="high"` on any ancestor maps step 9 to step 12, step 10 to a
mix of steps 12 and 11, step 11 to step 12, and `theme-contrast` to step 1.
Soft, outline, and ghost variants and link text therefore use step 12 for
their text too.

A theme of gray uses this mapping by default, so a gray solid is
near-black in light mode and near-white in dark mode. Gray step 9 sits too
close to the soft variant and to a switch's off state, and white text on it
fails WCAG contrast in light mode. The fixed `gray` scale keeps its steps,
because components read it for UI that doesn't follow the theme. The
`contrastByDefault` list in `scales.config.json` names the roles that do
this, so a project can turn it off.

### System contrast settings stack on top

`data-contrast` is a design choice. Two operating system settings sit
beside it, and the CSS handles each one separately.

`prefers-contrast: more` reports the user's "Increase contrast" setting on
macOS, iOS, Windows, and Android. When it matches, the generated CSS applies
the high-contrast mapping to the whole page. The user's setting wins over
our default, because it is an accessibility need, not a style choice.
Radix Themes does not connect its high-contrast option to this setting, so
this part is ours.

`forced-colors: active` reports a Windows contrast theme. The browser
replaces our colours with the user's system colours, so no scale or
`data-contrast` value has any effect. A control that relies on a background
alone to be seen turns into floating text. Every control therefore draws a
border, transparent when the design wants none, which the system then
paints in its own colour. Focus rings stay outlines, which forced colours
keep. Tailwind's `forced-colors:` variant covers the rare case that needs
more.

## Alternatives considered

### Keep the semantic layer

ADR-0008 rejected 12 steps as the contract because some theming approaches
don't ramp on lightness. Its examples were neon game UI and brutalist
themes with no hover colour. We now choose to be opinionated. Ora ships
lightness ramps, and a theme that wants something else restyles the
components. We lose the single token that restyled every hover, and we
gain the per-component styling we wanted.

ADR-0009 rejected direct scale use because `bg-gray-a3` hides intent and
makes components aware of the theme. The step jobs fit on one page and take
little time to learn. A convention check catches misuse that a reader would
miss. Role scales and the ancestor attribute keep components unaware of the
theme.

### Use Radix Colors as is

Rejected. It would end our scale maintenance, but it would tie our hues to
Radix's set and add a dependency. Our pipeline gives the same structure
from any seed.

### Keep the `theme` prop

Rejected. Authors had to thread the prop through every themed part, and
through context for portaled parts. Anyone copying a component inherited
that wiring. One ancestor attribute themes a whole region instead.

### Pick a hue with `data-accent`

Rejected. Radix Themes sets `data-accent-color="red"` because it serves
many themes and lets the consumer pick any hue at runtime. Ora picks its
hues when the project is set up, so a hue at the call site says nothing a
role doesn't. Red only ever means destructive. A role value also keeps the
meaning when the project changes its hues.

## Consequences

- Every component's classes change. The old role names go in one wave, not
  in a gradual migration.
- The step table becomes required reading. The docs carry it, and a
  convention check catches misuse, so an agent that skips the docs still
  fails the check.
- 13 components lose the `theme` prop, along with the context code that
  passes it to portaled parts. To list them, run
  `grep -rlE 'theme\?: ' apps/www/registry/ui`.
- `data-theme` reaches only the DOM below it, and a popup renders in a
  portal outside that tree. A popup takes `data-theme` on its `Content`.
  Menus pass their theme on to submenus through context, and Menubar
  passes its root `data-theme` to each menu's `Content`. That context is
  smaller than the old `theme` wiring, but it does not go away.
- next-themes can write the colour mode to `data-theme` when a project sets
  `attribute="data-theme"`. That collides with ours. The docs site uses
  `attribute="class"`, and a project that uses next-themes must too.
- Light gray 11 is darker than today's `gray-900` (lightness 0.478 against
  0.556).

- Placeholder contrast in light mode drops from 4.31 to 4.06. Both values
  are below the 4.5 ratio that WCAG AA sets for body text, as today.
- White text on light gray 9 is below the 4.5 ratio. Every solid gray
  surface fails, in 15 docs previews. They are listed in
  `apps/www/tests/previews.a11y-baseline.json` rather than given an
  exception in the components. The fix belongs in the gray seed: a seed
  whose step 9 carries white text passes, and the entries come out of the
  baseline when the regenerated scales land.

## Followups

- Write a codemod that maps each old role to a default step. Then review
  each component page. The codemod is
  `apps/www/scripts/codemods/twelve-step.mjs`.
- Add a convention check that fails on old role names, on hue names in
  components, and on text in steps 2 to 5. Step 1 stays allowed as the text
  on a step 12 fill. The check is in `apps/www/scripts/check-conventions.ts`.
  The old-name rule only guards the migration. Delete it once no open
  branch still uses the old names. The hue-name and text rules stay.
- Move the ramp generator into the repo.
- Add the `prefers-contrast: more` rule to the generator. Decide whether
  it also strengthens borders, for example step 6 to step 7.
- Check every component with forced colours on during the migration, and
  give each borderless control a transparent border.
