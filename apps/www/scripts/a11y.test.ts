import { describe, expect, it } from 'vitest';
import { resolvePreviewArgs } from './a11y';

const entries = [
  { slug: 'badge-hero', componentDir: 'badge' },
  { slug: 'badge-theme', componentDir: 'badge' },
  { slug: 'button-hero', componentDir: 'button' },
  { slug: 'alert-dialog-hero', componentDir: 'alert-dialog' },
];

describe('resolvePreviewArgs', () => {
  it('expands a component folder to all its preview files', () => {
    expect(resolvePreviewArgs(['badge'], entries)).toEqual({
      ok: true,
      slugs: ['badge-hero', 'badge-theme'],
    });
  });

  it('accepts a preview file slug and dedupes across args', () => {
    expect(resolvePreviewArgs(['badge-hero', 'badge', 'button-hero'], entries)).toEqual({
      ok: true,
      slugs: ['badge-hero', 'badge-theme', 'button-hero'],
    });
  });

  it('suggests close matches for a typo', () => {
    const r = resolvePreviewArgs(['badg'], entries);
    expect(r).toMatchObject({ ok: false });
    expect(!r.ok && r.message).toContain('badge');
  });

  it('lists the valid folders when nothing is close', () => {
    const r = resolvePreviewArgs(['zzzzzz'], entries);
    expect(!r.ok && r.message).toContain('badge, button, alert-dialog');
  });

  it('fails the whole run when any name is unknown', () => {
    expect(resolvePreviewArgs(['badge', 'nope-nope'], entries).ok).toBe(false);
  });
});
