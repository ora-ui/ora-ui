import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { affectedPreviews, buildGraph, changedBaselineIds } from './affected-previews';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const base = process.argv[2];
if (!base) {
  console.error('usage: affected-previews.cli.ts <base-ref>');
  process.exit(2);
}

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf-8', maxBuffer: 64 << 20 });
}

function baselineAt(rev: string): string {
  try {
    return git('show', `${rev}:apps/www/tests/previews.a11y-baseline.json`);
  } catch {
    return '';
  }
}

const changed = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
const baselineIds = changed.includes('apps/www/tests/previews.a11y-baseline.json')
  ? changedBaselineIds(baselineAt(git('merge-base', base, 'HEAD').trim()), baselineAt('HEAD'))
  : [];

console.log(JSON.stringify(affectedPreviews(changed, buildGraph(repoRoot), baselineIds), null, 2));
