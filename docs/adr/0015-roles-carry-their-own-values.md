# ADR-0015: Roles carry their own values, named for their job

## Status

Accepted on 2026-12-13. Amends [ADR-0014](0014-twelve-step-scales.md).

## Context

ADR-0014 generated two layers of variables. Each hue had a scale,
`--scale-<hue>-<step>`, and each role read one of them, as in
`--accent-9: var(--scale-blue-9)`. `.dark` swapped the hue scales and the
roles followed. The generated `scales.css` was 783 lines of hex.

Three things were wrong with that:

- Nothing read the hue layer except the roles. Components read roles or
  `theme-*`, and the conventions check already bans hue names in classes.
  The layer doubled the variable count and bought nothing.
- The default neutral role was called `gray`, the same name as the gray
  hue. `--gray-9` was a role and `--scale-gray-9` was a hue, so the prefix
  existed partly to keep two meanings of one word apart.
- The colour work happens in OKLCH, but the output was hex, so the CSS
  hid the lightness and chroma each step was built on.

## Decision

Roles carry their values directly. `:root` declares each role's light
steps and `.dark` declares its dark steps. There is no hue layer in the
CSS. A hue is an input to the generator and nothing more.

A role is named for its job, never for a colour. The neutral role is
`neutral`. The generator rejects a role named after any hue it knows, and
`check-conventions` flags `gray-*` classes as hue names. The rule is
enforced in code so it doesn't rely on a reviewer remembering it.

The generator prints every colour as `oklch()`. For each colour it uses
the fewest digits that still round-trip to the same sRGB bytes, so the
output matches the old hex values exactly.

## Alternatives considered

### Keep the hue layer for theming at runtime

A hue layer would let a page swap a role's hue in CSS without
regenerating. Nothing does that today, and a project picks hues in
`scales.config.json` and regenerates. If runtime hue swapping is needed
later, it can be added then.

### Print OKLCH at a fixed precision

Four decimals is enough for most colours but not at the gamut edge, where
it moved some channels by up to 0.44 of a byte. The shortest exact form
costs nothing and keeps the output identical.

### Print wide-gamut values

The ramp already computes Display P3 colours. Printing them would change
how colours look on P3 screens and would need a new round of contrast
checks. That is a separate decision.

## Consequences

- `scales.css` drops from 783 lines to 655 and holds no hex.
- Every colour resolves to the same sRGB value as before, in all 36
  combinations of light or dark, theme and contrast mode. A Playwright
  harness compared 5,472 computed colours, with a worst channel delta of
  0.44/255, below one byte.
- Classes and variables named `gray-*` are now `neutral-*`, and
  `data-theme="gray"` is `data-theme="neutral"`. The codemod at
  `apps/www/scripts/codemods/neutral-role.mjs` did the rename and can be
  rerun on a branch that still uses the old names.
- `--theme-*` is still declared at `:root` and on `[data-theme]`. A
  `.dark` class on an element below the root changes the role values there
  but not a `--theme-*` value inherited from above. This was already true
  under ADR-0014.
