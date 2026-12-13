import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { changedBaselineIds } from './affected-previews';

const BASELINE = 'apps/www/tests/previews.a11y-baseline.json';

export function git(repoRoot: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf-8', maxBuffer: 64 << 20 });
}

function lines(output: string): string[] {
  return output.split('\n').filter(Boolean);
}

function baselineAt(repoRoot: string, rev: string): string {
  try {
    return git(repoRoot, 'show', `${rev}:${BASELINE}`);
  } catch {
    return '';
  }
}

/* `after` is a revision, or undefined for the working tree. */
export function baselineIdsChanged(
  repoRoot: string,
  changed: string[],
  mergeBase: string,
  after?: string
): string[] {
  if (!changed.includes(BASELINE)) return [];
  const afterText =
    after === undefined
      ? fs.existsSync(path.join(repoRoot, BASELINE))
        ? fs.readFileSync(path.join(repoRoot, BASELINE), 'utf-8')
        : ''
      : baselineAt(repoRoot, after);
  return changedBaselineIds(baselineAt(repoRoot, mergeBase), afterText);
}

/* The CI view: commits on HEAD since it left `base`. */
export function committedChanges(repoRoot: string, base: string) {
  const mergeBase = git(repoRoot, 'merge-base', base, 'HEAD').trim();
  const changed = lines(git(repoRoot, 'diff', '--name-only', `${base}...HEAD`));
  return { changed, baselineIds: baselineIdsChanged(repoRoot, changed, mergeBase, 'HEAD') };
}

/* The local view: the working tree against the merge base, plus untracked files. */
export function workingTreeChanges(repoRoot: string, base: string) {
  const mergeBase = git(repoRoot, 'merge-base', base, 'HEAD').trim();
  const changed = [
    ...new Set([
      ...lines(git(repoRoot, 'diff', '--name-only', mergeBase)),
      ...lines(git(repoRoot, 'ls-files', '--others', '--exclude-standard')),
    ]),
  ];
  return { changed, baselineIds: baselineIdsChanged(repoRoot, changed, mergeBase) };
}
