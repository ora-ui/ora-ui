#!/usr/bin/env bash
# Builds everything /lab/landing-gl loads, in apps/www/public/landing-gl. Needs Blender, ffmpeg and Node.
#   BLENDER="python D:/webdev/home/scripts/blender.py" scene/gl.sh
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p scene/renders
pids=()
for only in lut mesh maps; do
  ${BLENDER:-blender} -b --factory-startup --python-exit-code 1 -P scene/gl.py -- --only "$only" "$@" >"scene/renders/gl-$only.log" 2>&1 &
  pids+=($!)
done
failed=0
for p in "${pids[@]}"; do wait "$p" || failed=1; done
grep -hE '^gl:|Error' scene/renders/gl-{lut,mesh,maps}.log || true
[ "$failed" = 0 ] || { echo "failed: see scene/renders/gl-*.log" >&2; exit 1; }
npx --yes @gltf-transform/cli@4 meshopt scene/renders/raw.glb apps/www/public/landing-gl/scene.glb --level high --quantize-position 16
npx prettier --write apps/www/public/landing-gl/scene.json
ls -l apps/www/public/landing-gl
