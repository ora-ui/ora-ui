/*
 * One-shot codemod for ADR-0014: data-accent picked a hue, data-theme picks a
 * role. Components read the swappable theme-* slot, and accent-* becomes the
 * fixed accent set. Rerunning it changes nothing.
 * Usage: node scripts/codemods/theme-slot.mjs [--dry]
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const wwwRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dry = process.argv.includes('--dry');

const ROLE_OF_HUE = { blue: 'accent', red: 'destructive', green: 'success', yellow: 'warning' };
const EXPORT_OF_HUE = { Blue: 'Accent', Red: 'Destructive', Green: 'Success', Yellow: 'Warning' };

/* The ThemingPanel's swatches pick the accent hue itself, not a role. */
const HUE_PICKERS = new Set(['playground/components/controls-sidebar.tsx']);

const tracked = execSync(
  'git ls-files registry/ui playground docs/components docs/previews docs/content/components templates tests/previews.a11y-baseline.json',
  { cwd: wwwRoot, encoding: 'utf8' }
)
  .split('\n')
  .filter((f) => f && !f.includes('.generated.'));

const code = (file) => /\.(tsx?|hbs)$/.test(file);

function rewrite(file, source) {
  let out = source
    .replace(/(?<=-)accent-(a?(?:1[0-2]|[1-9])|contrast)(?![\w-])/g, 'theme-$1')
    .replaceAll('data-accent', 'data-theme');

  if (file.endsWith('.json')) {
    return out.replace(/"([\w-]+)-accent\/(\w+)"/g, (_, slug, value) => {
      return `"${slug}-theme/${ROLE_OF_HUE[value] ?? value}"`;
    });
  }

  if (!HUE_PICKERS.has(file)) {
    out = out.replace(/(['"])(blue|red|green|yellow)\1/g, (_, q, hue) => q + ROLE_OF_HUE[hue] + q);
  }

  if (file.endsWith('.mdx')) {
    return out.replace(/name="([\w-]+)-accent"/g, 'name="$1-theme"');
  }

  if (code(file) && !HUE_PICKERS.has(file)) {
    out = out
      .replace(/(?<![\w'"])accent(?=Map\b|(?![\w'"-]))/g, 'theme')
      .replace(/resolvedAccent/g, 'resolvedTheme')
      .replace(/label: 'Accent'/g, "label: 'Theme'");
  }
  if (HUE_PICKERS.has(file)) {
    out = out.replace("controlKey === 'accent'", "controlKey === 'theme'");
  }

  if (/^docs\/previews\/.+-accent\.tsx$/.test(file)) {
    out = out.replace(
      /\b(\w+?)(Blue|Red|Green|Yellow)\b/g,
      (_, name, hue) => name + EXPORT_OF_HUE[hue]
    );
  }
  return out;
}

let changed = 0;
for (const file of tracked) {
  const abs = path.join(wwwRoot, file);
  const before = fs.readFileSync(abs, 'utf8');
  const after = rewrite(file, before);
  const renamed = file.replace(/-accent\.tsx$/, '-theme.tsx');
  if (after === before && renamed === file) continue;
  changed++;
  console.log(renamed === file ? file : `${file} -> ${renamed}`);
  if (dry) continue;
  fs.writeFileSync(abs, after);
  if (renamed !== file) execSync(`git mv ${file} ${renamed}`, { cwd: wwwRoot });
}
console.log(`theme-slot: ${changed} file(s) ${dry ? 'would change' : 'changed'}`);
