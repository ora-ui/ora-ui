interface Entry {
  slug: string;
  componentDir: string;
}

export type Resolved = { ok: true; slugs: string[] } | { ok: false; message: string };

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

function closeMatches(name: string, candidates: string[]): string[] {
  return candidates
    .filter((c) => c.includes(name) || name.includes(c) || distance(name, c) <= 2)
    .slice(0, 5);
}

/* Each arg is a component folder (all its previews) or one preview file slug. */
export function resolvePreviewArgs(args: string[], entries: Entry[]): Resolved {
  const folders = [...new Set(entries.map((e) => e.componentDir))];
  const slugs = new Set<string>();
  const problems: string[] = [];

  for (const name of args) {
    const inFolder = entries.filter((e) => e.componentDir === name);
    if (inFolder.length > 0) {
      for (const e of inFolder) slugs.add(e.slug);
    } else if (entries.some((e) => e.slug === name)) {
      slugs.add(name);
    } else {
      const near = closeMatches(name, [...folders, ...entries.map((e) => e.slug)]);
      problems.push(
        near.length > 0
          ? `unknown "${name}". Did you mean: ${near.join(', ')}?`
          : `unknown "${name}". Valid components: ${folders.join(', ')}`
      );
    }
  }

  if (problems.length > 0) return { ok: false, message: problems.join('\n') };
  return { ok: true, slugs: [...slugs].sort() };
}
