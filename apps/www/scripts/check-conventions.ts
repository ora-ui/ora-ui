import fs from 'fs';
import path from 'path';
import ts from 'typescript';

type RuleId = 'data-slot' | 'docs-page' | 'playground-entry' | 'install-file';

interface Violation {
  component: string;
  rule: RuleId;
  part?: string;
}

interface Component {
  slug: string;
  source: ts.SourceFile;
}

interface Rule {
  section: string;
  find: (component: Component, wwwRoot: string) => Violation[];
  problem: (v: Violation) => string;
  fix: (v: Violation) => string;
}

const ARCHETYPES = 'docs/patterns/archetypes.md';
const BASELINE_FILE = 'scripts/conventions-baseline.json';

export const violationKey = (v: Violation) =>
  [v.component, v.rule, v.part].filter(Boolean).join(':');

function walk(node: ts.Node, visit: (n: ts.Node) => void) {
  visit(node);
  node.forEachChild((child) => walk(child, visit));
}

function nameText(name: ts.Node): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  if (ts.isJsxNamespacedName(name)) return `${name.namespace.text}:${name.name.text}`;
}

function countKeys(keys: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
}

function exportedComponents(source: ts.SourceFile): Map<string, ts.Node> {
  const local = new Map<string, ts.Node>();
  const exported = new Set<string>();
  for (const stmt of source.statements) {
    const isExported = ts
      .getModifiers(stmt as ts.HasModifiers)
      ?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isFunctionDeclaration(stmt) && stmt.name) {
      local.set(stmt.name.text, stmt);
      if (isExported) exported.add(stmt.name.text);
    } else if (ts.isVariableStatement(stmt)) {
      for (const d of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(d.name) || !d.initializer) continue;
        if (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) {
          local.set(d.name.text, d.initializer);
          if (isExported) exported.add(d.name.text);
        }
      }
    } else if (
      ts.isExportDeclaration(stmt) &&
      stmt.exportClause &&
      ts.isNamedExports(stmt.exportClause)
    ) {
      for (const el of stmt.exportClause.elements) exported.add((el.propertyName ?? el.name).text);
    }
  }
  const components = new Map<string, ts.Node>();
  for (const name of exported) {
    const fn = local.get(name);
    if (fn && /^[A-Z]/.test(name)) components.set(name, fn);
  }
  return components;
}

function fileRule(
  relPath: (slug: string) => string,
  what: string,
  fix: (slug: string) => string,
  rule: RuleId
): Rule {
  return {
    section: 'docs-page-playground-entry-and-install-file',
    find: ({ slug }, wwwRoot) =>
      fs.existsSync(path.join(wwwRoot, relPath(slug))) ? [] : [{ component: slug, rule }],
    problem: () => `no ${what}`,
    fix: (v) => `add apps/www/${relPath(v.component)}. ${fix(v.component)}`,
  };
}

const RULES: Record<RuleId, Rule> = {
  'data-slot': {
    section: 'data-attributes',
    find: ({ slug, source }) =>
      [...exportedComponents(source)]
        .filter(([, fn]) => {
          let hasSlot = false;
          let rendersElement = false;
          walk(fn, (n) => {
            if (
              (ts.isJsxAttribute(n) || ts.isPropertyAssignment(n)) &&
              nameText(n.name) === 'data-slot'
            )
              hasSlot = true;
            if (
              ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) &&
                !n.tagName.getText().endsWith('.Provider')) ||
              (ts.isCallExpression(n) && n.expression.getText() === 'useRender')
            )
              rendersElement = true;
          });
          return rendersElement && !hasSlot;
        })
        .map(([part]) => ({ component: slug, rule: 'data-slot', part })),
    problem: (v) => `${v.part} renders without a data-slot`,
    fix: (v) =>
      `set data-slot="${v.component}" (root) or "${v.component}-<part>" on the element ${v.part} renders`,
  },
  'docs-page': fileRule(
    (slug) => `docs/content/components/${slug}.mdx`,
    'docs page',
    (slug) =>
      `\`pnpm --filter www scaffold component ${slug} ...\` writes it for a new component, or \`pnpm --filter www scaffold docs ${slug} ...\` for an existing one`,
    'docs-page'
  ),
  'playground-entry': fileRule(
    (slug) => `playground/entries/${slug}.tsx`,
    'playground entry',
    () =>
      'Copy the shape of playground/entries/button.tsx. For a new component, `pnpm --filter www scaffold component` writes it',
    'playground-entry'
  ),
  'install-file': fileRule(
    (slug) => `public/r/${slug}.json`,
    'published install file',
    () => '`pnpm --filter www build:registry` writes it',
    'install-file'
  ),
};

function findViolations(wwwRoot: string): Violation[] {
  const uiDir = path.join(wwwRoot, 'registry/ui');
  const components: Component[] = fs
    .readdirSync(uiDir)
    .filter((f) => f.endsWith('.tsx'))
    .sort()
    .map((f) => ({
      slug: path.basename(f, '.tsx'),
      source: ts.createSourceFile(
        f,
        fs.readFileSync(path.join(uiDir, f), 'utf-8'),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      ),
    }));
  return components.flatMap((c) =>
    (Object.values(RULES) as Rule[]).flatMap((rule) => rule.find(c, wwwRoot))
  );
}

function readBaseline(wwwRoot: string): string[] {
  const file = path.join(wwwRoot, BASELINE_FILE);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : [];
}

export function checkConventions(wwwRoot: string, baseline = readBaseline(wwwRoot)) {
  const violations = findViolations(wwwRoot);
  /* Compared as counts, so a second break under an already-baselined key still fails. */
  const allowed = countKeys(baseline);
  const added = violations.filter((v) => {
    const key = violationKey(v);
    const left = allowed.get(key) ?? 0;
    allowed.set(key, left - 1);
    return left <= 0;
  });
  const current = countKeys(violations.map(violationKey));
  const fixed = baseline.filter((key) => {
    const left = current.get(key) ?? 0;
    current.set(key, left - 1);
    return left <= 0;
  });
  return { violations, added, fixed };
}

export function formatViolation(v: Violation): string {
  const rule = RULES[v.rule];
  return [
    `${v.component}: ${rule.problem(v)} [${violationKey(v)}]`,
    `  fix: ${rule.fix(v)}`,
    `  see: ${ARCHETYPES}#${rule.section}`,
  ].join('\n');
}

export function formatFixed(key: string): string {
  return `${key}: fixed, but still listed in apps/www/${BASELINE_FILE}. Delete that entry so the baseline only shrinks.`;
}
