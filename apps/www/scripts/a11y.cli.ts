import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolvePreviewArgs } from './a11y';
import { affectedPreviews, buildGraph } from './affected-previews';
import { parsePreviewsDir } from './gen-registry';
import { workingTreeChanges } from './git-changes';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const wwwDir = path.join(repoRoot, 'apps/www');

const argv = process.argv.slice(2);
const dashes = argv.indexOf('--');
const names = dashes === -1 ? argv : argv.slice(0, dashes);
const passthrough = dashes === -1 ? [] : argv.slice(dashes + 1);

const entries = parsePreviewsDir(path.join(wwwDir, 'docs/previews'));
let slugs: string[];

if (names.length > 0) {
  const resolved = resolvePreviewArgs(names, entries);
  if (!resolved.ok) {
    console.error(resolved.message);
    process.exit(1);
  }
  slugs = resolved.slugs;
  console.log(`checking ${slugs.length} preview files: ${slugs.join(', ')}`);
} else {
  const base = process.env.ORA_A11Y_BASE ?? 'origin/develop';
  const { changed, baselineIds } = workingTreeChanges(repoRoot, base);
  const result = affectedPreviews(changed, buildGraph(repoRoot), baselineIds);
  if (result.kind === 'all') {
    slugs = [];
    console.log(`checking every preview. ${result.reason}`);
  } else if (result.previews.length === 0) {
    console.log(`nothing changed since ${base} affects a preview`);
    process.exit(0);
  } else {
    slugs = result.previews;
    console.log(`checking ${slugs.length} preview files changed since ${base}:`);
    for (const slug of slugs) console.log(`  ${slug} (${result.because[slug]})`);
  }
}

/* The html reporter serves a report and waits when a test fails, which hangs an agent. */
const reporter = passthrough.some((a) => a.startsWith('--reporter')) ? [] : ['--reporter=list'];
const run = spawnSync(
  'pnpm',
  ['exec', 'playwright', 'test', 'tests/previews.spec.ts', ...reporter, ...passthrough],
  {
    cwd: wwwDir,
    stdio: 'inherit',
    env: slugs.length > 0 ? { ...process.env, ORA_PREVIEWS: slugs.join(',') } : process.env,
  }
);
process.exit(run.status ?? 1);
