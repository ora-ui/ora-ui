import fs from 'fs';
import path from 'path';
import ts from 'typescript';

type RuleId =
  | 'data-slot'
  | 'docs-page'
  | 'playground-entry'
  | 'install-file'
  | 'old-colour'
  | 'hue-name'
  | 'renamable-role'
  | 'faint-text';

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
  see: string;
  find: (component: Component, wwwRoot: string) => Violation[];
  problem: (v: Violation) => string;
  fix: (v: Violation) => string;
}

const ARCHETYPES = 'docs/patterns/archetypes.md';
const STEP_JOBS = 'docs/adr/0014-twelve-step-scales.md#each-step-has-a-job';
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
    see: `${ARCHETYPES}#docs-page-playground-entry-and-install-file`,
    find: ({ slug }, wwwRoot) =>
      fs.existsSync(path.join(wwwRoot, relPath(slug))) ? [] : [{ component: slug, rule }],
    problem: () => `no ${what}`,
    fix: (v) => `add apps/www/${relPath(v.component)}. ${fix(v.component)}`,
  };
}

const ROLE_SCALES = 'gray|accent|success|warning|destructive|theme';

const OLD_ROLES = new Set([
  'active',
  'border',
  'border-strong',
  'border-subtle',
  'disabled',
  'fill',
  'focus',
  'focus-fill',
  'hover',
  'interactive',
  'interactive-strong',
  'interactive-subtle',
  'line',
  'line-subtle',
  'line-ui',
  'muted',
  'on-fill',
  'on-solid',
  'overlay',
  'primary',
  'ring',
  'secondary',
  'separator',
  'solid',
  'solid-interactive',
  'subtle',
  'surface-1',
  'surface-2',
  'ui',
  'ui-label',
  'ui-subtle',
]);

const OLD_STEP = new RegExp(`^(${ROLE_SCALES})-a?(50|[1-9]00|950)$`);
/* Step 1 stays allowed because it is the text on a step 12 fill. */
const FAINT_STEP = new RegExp(`^(${ROLE_SCALES})-(a?[2-5]|a1)$`);
const HUE =
  /^(scale-)?(slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(-|$)/;
/* registry/theme/scales.config.json can rename these, so only data-theme may choose them. */
const RENAMABLE_ROLE = /^(accent|success|warning)-/;
const COLOUR_UTILITY =
  /^(bg|text|border(?:-[xytrblse])?|ring|ring-offset|inset-ring|outline|fill|stroke|divide|placeholder|caret|accent|decoration|shadow|inset-shadow|from|via|to)-(.+)$/;
const LINE_STYLE_UTILITIES = new Set(['border', 'outline', 'decoration', 'divide']);

interface ColourClass {
  utility: string;
  colour: string;
  token: string;
}

function colourClasses(source: ts.SourceFile): ColourClass[] {
  const classes: ColourClass[] = [];
  walk(source, (n) => {
    if (!ts.isStringLiteralLike(n) && !ts.isTemplateLiteralToken(n)) return;
    for (const raw of n.text.split(/\s+/)) {
      const token = raw
        .split(':')
        .pop()!
        .replace(/^[!-]+|!$/g, '')
        .replace(/\/[\w.[\]]+$/, '');
      const match = COLOUR_UTILITY.exec(token);
      if (!match) continue;
      const [, utility, value] = match;
      const colour = value.replace(/^\(--(?:color-)?(.+)\)$/, '$1');
      classes.push({ utility: utility.replace(/-[xytrblse]$/, ''), colour, token });
    }
  });
  return classes;
}

function colourRule(
  rule: RuleId,
  matches: (c: ColourClass) => boolean,
  problem: (part: string) => string,
  fix: string
): Rule {
  return {
    see: STEP_JOBS,
    find: ({ slug, source }) =>
      colourClasses(source)
        .filter(matches)
        .map((c) => ({ component: slug, rule, part: c.token })),
    problem: (v) => problem(v.part!),
    fix: () => fix,
  };
}

const RULES: Record<RuleId, Rule> = {
  'data-slot': {
    see: `${ARCHETYPES}#data-attributes`,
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
  'old-colour': colourRule(
    'old-colour',
    ({ utility, colour }) =>
      OLD_STEP.test(colour) ||
      (OLD_ROLES.has(colour) && !(colour === 'solid' && LINE_STYLE_UTILITIES.has(utility))),
    (part) => `${part} uses a colour name from before the twelve-step scales`,
    'use a role scale step, such as bg-theme-9, text-gray-11 or border-gray-a7'
  ),
  'hue-name': colourRule(
    'hue-name',
    ({ colour }) => HUE.test(colour),
    (part) => `${part} names a hue`,
    'use theme, which data-theme points at a role, or gray or destructive'
  ),
  'renamable-role': colourRule(
    'renamable-role',
    ({ colour }) => RENAMABLE_ROLE.test(colour),
    (part) => `${part} reads a role that a project can rename`,
    'use theme and let data-theme choose the role. Components read only theme, gray and destructive by name'
  ),
  'faint-text': colourRule(
    'faint-text',
    ({ utility, colour }) => utility === 'text' && FAINT_STEP.test(colour),
    (part) => `${part} sets text in steps 2 to 5, which are backgrounds`,
    'use step 11 or 12 for text'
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
    `  see: ${rule.see}`,
  ].join('\n');
}

export function formatFixed(key: string): string {
  return `${key}: fixed, but still listed in apps/www/${BASELINE_FILE}. Delete that entry so the baseline only shrinks.`;
}
