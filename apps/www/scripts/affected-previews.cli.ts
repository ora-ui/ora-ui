import path from 'path';
import { fileURLToPath } from 'url';
import { affectedPreviews, buildGraph } from './affected-previews';
import { committedChanges } from './git-changes';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const base = process.argv[2];
if (!base) {
  console.error('usage: affected-previews.cli.ts <base-ref>');
  process.exit(2);
}

const { changed, baselineIds } = committedChanges(repoRoot, base);
console.log(JSON.stringify(affectedPreviews(changed, buildGraph(repoRoot), baselineIds), null, 2));
