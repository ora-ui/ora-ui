import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const wwwRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dry = process.argv.includes('--dry');

const HUE_PICKERS = new Set([
  'registry/theme/scales.config.json',
  'playground/components/controls-sidebar.tsx',
  'tests/playground-theming.spec.ts',
]);

const tracked = execSync(
  'git ls-files registry playground docs templates header app specimens tests',
  {
    cwd: wwwRoot,
    encoding: 'utf8',
  }
)
  .split('\n')
  .filter((f) => f && !f.includes('.generated.') && f !== 'registry/theme/scales.css');

const STEP = /(?<!\w)gray-(?=(?:a?(?:1[0-2]|[1-9])|contrast)(?!\w))/g;
const ROLE_VALUE = /(['"])gray\1/g;

function rewrite(file, source) {
  let out = source.replace(STEP, 'neutral-');
  if (HUE_PICKERS.has(file)) return out;
  out = out
    .replace(ROLE_VALUE, '$1neutral$1')
    .replace(/(-theme\/)gray"/g, '$1neutral"')
    .replace(/default is `gray`/g, 'default is `neutral`');
  if (/^docs\/previews\/.+-theme\.tsx$/.test(file) || file.startsWith('specimens/')) {
    out = out.replace(/\b(\w*)Gray\b/g, '$1Neutral').replace(/'Gray'/g, "'Neutral'");
  }
  return out;
}

let changed = 0;
for (const file of tracked) {
  const abs = path.join(wwwRoot, file);
  const before = fs.readFileSync(abs, 'utf8');
  const after = rewrite(file, before);
  if (after === before) continue;
  changed++;
  console.log(file);
  if (!dry) fs.writeFileSync(abs, after);
}
console.log(`neutral-role: ${changed} file(s) ${dry ? 'would change' : 'changed'}`);
