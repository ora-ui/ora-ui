# ADR-0015: Roles are named for their job

## Status

Accepted on 2026-12-13. Amends [ADR-0014](0014-twelve-step-scales.md).

## Context

ADR-0014 generated two layers of variables. Each hue had a scale,
`--scale-<hue>-<step>`, and each role pointed at one, as in
`--accent-9: var(--scale-blue-9)`. The generated `scales.css` was 783
lines of hex.

Three things were wrong with that:

- The default neutral role was called `gray`, the same name as the gray
  hue. The `scale-` prefix existed to keep two meanings of one word apart.
- Each role carried `--<role>-11-base`, a second copy of step 11. High
  contrast overwrites step 11 with step 12, and the hover mix on step 10
  needs the original step 11. The hue scale already holds that value and
  high contrast never touches it, so the copies on roles were redundant.
- The colour work happens in OKLCH, but the output was hex, so the CSS
  hid the lightness and chroma each step was built on.

## Decision

A role is named for its job, never for a colour. The neutral role is
`neutral`. The generator rejects a role named after any hue it knows, and
`check-conventions` flags `gray-*` classes as hue names.

Because no role can share a name with a hue, the hue scales drop their
prefix: `--blue-9`, `--gray-9`. Roles point at them, as in
`--accent-9: var(--blue-9)`. To change the blue every role uses, change
one hue.

High contrast mixes each role's step 10 from its hue's step 11. Only
`theme` keeps a copy, `--theme-11-copy`, because the shared high-contrast
rule for `[data-theme]` can't name the role's hue.

The generator prints every colour as `oklch()`. For each colour it uses
the fewest digits that still round-trip to the same sRGB bytes.

## Alternatives considered

### Roles carry their values, with no hue layer

This gives a smaller file (655 lines against 770). To change a hue you
would regenerate, or override each role that uses it. A hue layer lets a
project override `--blue-9` once in its own CSS, and gives charts and
palette pages a colour to read that isn't a role.

### Repeat the role declarations under `.dark`

Roles are declared at `:root`, so a `.dark` class below the root changes
the hues but not the roles that point at them. Repeating the roles under
`.dark` fixes that, but a nested `.dark` would then reset the
high-contrast steps inside a `[data-contrast='high']` subtree. Nothing in
the repo puts `.dark` below the root, so we don't repeat them.

### Print OKLCH at a fixed precision

Four decimals is enough for most colours but not at the gamut edge, where
it moved some channels by up to 0.44 of a byte. The shortest exact form
costs nothing and keeps the output identical.

### Print wide-gamut values

The ramp already computes Display P3 colours. Printing them would change
how colours look on P3 screens and would need a new round of contrast
checks. That is a separate decision.

## Consequences

- Every colour resolves to the same sRGB value as before, in all 36
  combinations of light or dark, theme and contrast mode. A Playwright
  harness compared 5,472 computed colours.
- Classes and variables named `gray-*` that meant the role are now
  `neutral-*`, and `data-theme="gray"` is `data-theme="neutral"`. The
  codemod at `apps/www/scripts/codemods/neutral-role.mjs` did the rename
  and can be rerun on a branch that still uses the old names.
- `--gray-*` now names the gray hue. Components still never read a hue.
- Dark mode applies at the root only, as before.
