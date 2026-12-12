import { highlight } from 'fumadocs-core/highlight';
import { ExampleCode } from '@/docs/components/example-code';
import type { Section } from '@/specimens/sheets';

export async function ExampleCard({ section }: { section: Section }) {
  const highlighted = await highlight(section.source, {
    lang: 'tsx',
    themes: { light: 'github-light-default', dark: 'github-dark' },
  });
  const captioned = section.specimens.length > 1;
  const row = (
    <div className="flex min-h-40 flex-wrap items-center justify-center gap-x-10 gap-y-8 p-4 sm:p-8">
      {section.specimens.map(({ name, label, Component }) => (
        <figure key={name} className="flex min-w-0 grow flex-col items-center gap-3">
          <Component />
          {captioned && <figcaption className="text-xs text-gray-11">{label}</figcaption>}
        </figure>
      ))}
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-a7" data-example={section.slug}>
      {row}
      {section.contrast && (
        <div data-contrast="high" className="border-t border-gray-a7">
          <p className="px-4 pt-4 text-xs text-gray-11 sm:px-8">High contrast</p>
          {row}
        </div>
      )}
      <ExampleCode highlighted={highlighted} source={section.source} />
    </div>
  );
}
