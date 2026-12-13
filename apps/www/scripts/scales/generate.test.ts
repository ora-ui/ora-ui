import { describe, expect, it } from 'vitest';
import { buildCss } from './generate.mjs';

const roles = {
  neutral: 'gray',
  accent: 'blue',
  success: 'green',
  warning: 'yellow',
  destructive: 'red',
};

function ruleBody(css: string, selector: string) {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf('}', start));
}

describe('buildCss', () => {
  it('names the scale, its utilities and its data-theme value after the configured role', () => {
    const { accent, ...rest } = roles;
    const css = buildCss({ roles: { ...rest, brand: accent }, contrastByDefault: ['neutral'] });

    expect(css).toMatch(/--blue-9: oklch\(/);
    expect(css).toContain('--brand-9: var(--blue-9);');
    expect(css).toContain('--color-brand-9: var(--brand-9);');
    expect(ruleBody(css, "[data-theme='brand']")).toContain('--theme-9: var(--brand-9);');
    expect(css).not.toMatch(/--accent-|data-theme='accent'/);
  });

  it('gives a contrast-by-default role step 12 for its solid when the theme points at it', () => {
    const css = buildCss({ roles, contrastByDefault: ['neutral'] });

    expect(ruleBody(css, "[data-theme='neutral']")).toContain('--theme-9: var(--theme-12);');
    expect(ruleBody(css, "[data-theme='accent']")).not.toContain('--theme-9: var(--theme-12);');
  });

  it('keeps neutral at step 9 when contrast by default is off', () => {
    const css = buildCss({ roles, contrastByDefault: [] });

    expect(ruleBody(css, "[data-theme='neutral']")).not.toContain('--theme-9: var(--theme-12);');
  });

  it('prints every colour as oklch', () => {
    const css = buildCss({ roles, contrastByDefault: ['neutral'] });

    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i);
  });

  it('declares each property once per rule', () => {
    const css = buildCss({ roles, contrastByDefault: ['neutral'] });

    for (const body of css.split('}')) {
      const props = [...body.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
      expect(props).toEqual([...new Set(props)]);
    }
  });

  it('rejects a config that drops a role components read by name', () => {
    const { destructive: _, ...rest } = roles;

    expect(() => buildCss({ roles: rest, contrastByDefault: [] })).toThrow(
      'roles must include destructive'
    );
  });

  it('rejects a role named after a colour', () => {
    const { neutral, ...rest } = roles;

    expect(() =>
      buildCss({ roles: { ...rest, neutral, gray: neutral }, contrastByDefault: [] })
    ).toThrow('"gray" names a colour');
  });

  it('rejects an unknown hue and an unknown contrast role', () => {
    expect(() =>
      buildCss({ roles: { ...roles, accent: 'teal' }, contrastByDefault: ['brand'] })
    ).toThrow(/accent: no hue named "teal"[\s\S]*contrastByDefault: no role named "brand"/);
  });
});
