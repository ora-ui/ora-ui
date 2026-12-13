import { highlight } from 'fumadocs-core/highlight';
import { ExampleCode } from '@/docs/components/example-code';
import type { Section } from '@/docs/lib/examples';

export async function ExampleCard({ section }: { section: Section }) {
  const highlighted = await highlight(section.source, {
    lang: 'tsx',
    themes: { light: 'github-light-default', dark: 'github-dark' },
  });

  return (
    <div
      className="overflow-hidden rounded-(--radius-panel) border border-neutral-a6"
      data-example={section.slug}
    >
      <div className="flex min-h-40 flex-wrap items-center justify-center gap-x-10 gap-y-8 p-4 sm:p-8">
        {section.variants.map(({ name, label, Component }) => (
          <figure key={name} className="flex min-w-0 grow flex-col items-center gap-3">
            {section.captioned && (
              <figcaption className="text-xs text-neutral-11">{label}</figcaption>
            )}
            <Component />
          </figure>
        ))}
      </div>
      <ExampleCode highlighted={highlighted} source={section.source} />
    </div>
  );
}
