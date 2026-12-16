#!/usr/bin/env bash
# Renders the landing plate and the state sprites of its interactive pieces into apps/www/public/landing.
# Every render shares the camera, light and seed, so a sprite drops onto the plate pixel for pixel.
#   scene/sprites.sh [scale] [samples]     scale 1 = 1920×1200 (quick), 2 = 3840×2400 (ship)
set -euo pipefail
cd "$(dirname "$0")/.."

B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/blender}
SCALE=${1:-1}
SAMPLES=${2:-256}
OUT=apps/www/public/landing
mkdir -p "$OUT"

LOOK=(--light sun --dist 3500 --exposure 0.45 --bar-x -560 --samples "$SAMPLES" --w $((1920 * SCALE)) --h $((1200 * SCALE)))
render() { "$B" -b -P scene/build.py -- "${LOOK[@]}" "$@" 2>&1 | grep -E "Error|Traceback|Saved:" || true; }

# Each theme gets its own set in $OUT/<theme>/. The pieces sit in the same place in both, so one
# meta file (written from the light set) places them.
sprite() { render "$@"; }
for theme in light dark; do
  T="$OUT/$theme"
  mkdir -p "$T"
  meta() { [ "$theme" = light ] && echo --meta "$OUT/$1.json" || true; }
  on=0; [ "$theme" = dark ] && on=1
  # The plate: everything at rest; the dark-mode switch shows the theme.
  render --theme "$theme" --switch-t "$on" --out "$T/plate.avif"

  # Sprites cover the piece's whole cell: hover and focus light the cell's guides in the accent ("lit").
  # The switch sliding on, eased: frame 0 is off, frame 5 is on; each plain and lit.
  i=0
  for t in 0 0.095 0.345 0.655 0.905 1; do
    sprite --theme "$theme" --sprite switch-dark --switch-t "$t" --out "$T/switch-$i.avif" $(meta switch)
    sprite --theme "$theme" --sprite switch-dark --switch-t "$t" --lit --out "$T/switch-$i-lit.avif"
    i=$((i + 1))
  done

  # The buttons: at rest, lit (focus), hover (lit, lifted a touch) and pressed (lit). The plate's
  # switch matches the theme, so these carry it too.
  for piece in button:button-solid docs:button-soft github:button-surface browse:button-outline; do
    name=${piece%%:*} spec=${piece#*:}
    sprite --theme "$theme" --switch-t "$on" --sprite "$spec" --out "$T/$name-rest.avif" $(meta "$name")
    sprite --theme "$theme" --switch-t "$on" --sprite "$spec" --lit --out "$T/$name-lit.avif"
    for state in hover pressed; do
      sprite --theme "$theme" --switch-t "$on" --sprite "$spec" --button "$state" --lit --out "$T/$name-$state.avif"
    done
  done

  # The checkboxes: every combination of ticks (a bit per row), plain and lit (hover).
  for c in 0 1 2 3 4 5 6 7; do
    sprite --theme "$theme" --switch-t "$on" --sprite checkbox-group --checks "$c" --out "$T/checks-$c.avif" $( [ "$c" = 3 ] && meta checks )
    sprite --theme "$theme" --switch-t "$on" --sprite checkbox-group --checks "$c" --lit --out "$T/checks-$c-lit.avif"
  done
done
