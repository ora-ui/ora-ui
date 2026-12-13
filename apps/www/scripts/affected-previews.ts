import fs from 'fs';
import path from 'path';
import ts from 'typescript';

/* Module paths are repo-relative with forward slashes, e.g. apps/www/registry/ui/button.tsx. */
export type Graph = Record<string, string[]>;

export type Result =
  | { kind: 'all'; reason: string }
  | { kind: 'some'; previews: string[]; because: Record<string, string> };

const WWW = 'apps/www';
const BASELINE = `${WWW}/tests/previews.a11y-baseline.json`;
const SOURCE_EXT = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs'];
const SKIP_DIRS = new Set(['node_modules', '.next', '.next-e2e', '.next-verify', '.source']);

/*
 * A change here can alter any preview. Entries ending in "/" match a folder,
 * the rest match one file. Each preview also depends on everything the root
 * layout imports, which affectedPreviews adds from the graph.
 */
const GLOBAL: ReadonlyArray<{ path: string; reason: string }> = [
  { path: `${WWW}/registry/theme/`, reason: 'theme tokens and global styles' },
  { path: `${WWW}/app/preview/`, reason: 'the preview route' },
  { path: `${WWW}/app/layout.tsx`, reason: 'the root layout' },
  { path: `${WWW}/app/app.css`, reason: 'global css' },
  { path: `${WWW}/tests/previews.spec.ts`, reason: 'the preview spec' },
  { path: `${WWW}/scripts/gen-registry.ts`, reason: 'how previews are discovered' },
  { path: `${WWW}/scripts/gen-registry.cli.ts`, reason: 'how previews are discovered' },
  { path: `${WWW}/public/`, reason: 'static assets, which previews load by url' },
  { path: `${WWW}/playwright.config.ts`, reason: 'the Playwright config' },
  { path: `${WWW}/next.config.mjs`, reason: 'the Next.js config' },
  { path: `${WWW}/tailwind.config.ts`, reason: 'the Tailwind config' },
  { path: `${WWW}/postcss.config.mjs`, reason: 'the PostCSS config' },
  { path: `${WWW}/tsconfig.json`, reason: 'the TypeScript config' },
  { path: `${WWW}/package.json`, reason: 'the www dependencies' },
  { path: 'package.json', reason: 'the root dependencies' },
  { path: 'pnpm-lock.yaml', reason: 'the lockfile' },
  { path: 'pnpm-workspace.yaml', reason: 'the workspace config' },
  { path: '.npmrc', reason: 'the package manager config' },
  { path: '.github/workflows/playwright.yml', reason: 'the Playwright workflow' },
];

/*
 * The header renders on every preview page, so its own files count. The
 * registry components it imports (button, say) do not: a change to one still
 * selects that component's own previews, which render the header too.
 */
const LAYOUT_ROOTS = [`${WWW}/app/layout.tsx`, `${WWW}/lib/dev-pages.ts`];
const HEADER = `${WWW}/header/`;

function previewSlug(file: string): string | null {
  const m = /^apps\/www\/docs\/previews\/[^/]+\/([^/]+)\.tsx$/.exec(file);
  return m ? m[1] : null;
}

function layoutClosure(graph: Graph): Set<string> {
  const seen = new Set(LAYOUT_ROOTS);
  const queue = [...LAYOUT_ROOTS];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    const inHeader = file.startsWith(HEADER);
    for (const dep of graph[file] ?? []) {
      if (inHeader && !dep.startsWith(HEADER)) continue;
      if (!seen.has(dep)) {
        seen.add(dep);
        queue.push(dep);
      }
    }
  }
  return seen;
}

/* `baselineIds` are the preview ids ("button-theme/hero") whose a11y baseline entry changed. */
export function affectedPreviews(
  changed: string[],
  graph: Graph,
  baselineIds: string[] = []
): Result {
  const layoutFiles = layoutClosure(graph);
  for (const file of changed) {
    const hit = GLOBAL.find((g) =>
      g.path.endsWith('/') ? file.startsWith(g.path) : file === g.path
    );
    if (hit) return { kind: 'all', reason: `${file} changed: ${hit.reason}` };
    if (layoutFiles.has(file)) {
      return { kind: 'all', reason: `${file} changed: the root layout imports it` };
    }
  }

  const importers: Record<string, string[]> = {};
  for (const [file, deps] of Object.entries(graph)) {
    for (const dep of deps) (importers[dep] ??= []).push(file);
  }

  const because: Record<string, string> = {};
  for (const id of baselineIds) {
    const slug = id.split('/')[0];
    because[slug] ??= `${BASELINE} entry ${id}`;
  }
  for (const file of changed) {
    const seen = new Set([file]);
    const queue = [file];
    for (let cur = queue.pop(); cur !== undefined; cur = queue.pop()) {
      const slug = previewSlug(cur);
      if (slug) because[slug] ??= file;
      for (const parent of importers[cur] ?? []) {
        if (!seen.has(parent)) {
          seen.add(parent);
          queue.push(parent);
        }
      }
    }
  }
  return { kind: 'some', previews: Object.keys(because).sort(), because };
}

function walk(dir: string, out: string[]): void {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out);
    } else if (SOURCE_EXT.includes(path.extname(e.name))) {
      out.push(path.join(dir, e.name));
    }
  }
}

function resolveSpecifier(spec: string, fromFile: string, repoRoot: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = path.join(repoRoot, WWW, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  const candidates = [
    base,
    ...SOURCE_EXT.map((ext) => base + ext),
    ...SOURCE_EXT.map((ext) => path.join(base, `index${ext}`)),
  ];
  const hit = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
  return hit ? path.relative(repoRoot, hit).split(path.sep).join('/') : null;
}

/* Scans apps/www for imports, resolving relative paths and the `@/` alias. */
export function buildGraph(repoRoot: string): Graph {
  const files: string[] = [];
  walk(path.join(repoRoot, WWW), files);
  const graph: Graph = {};
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf-8');
    const specs = ts.preProcessFile(source, true, true).importedFiles.map((f) => f.fileName);
    const deps = specs.flatMap((s) => resolveSpecifier(s, file, repoRoot) ?? []);
    graph[path.relative(repoRoot, file).split(path.sep).join('/')] = [...new Set(deps)];
  }
  return graph;
}

export function changedBaselineIds(before: string, after: string): string[] {
  const a: Record<string, string[]> = before ? JSON.parse(before) : {};
  const b: Record<string, string[]> = after ? JSON.parse(after) : {};
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((id) => JSON.stringify(a[id]) !== JSON.stringify(b[id]))
    .sort();
}
