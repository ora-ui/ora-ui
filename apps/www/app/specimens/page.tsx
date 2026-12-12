import type { Metadata } from 'next';
import { highlight } from 'fumadocs-core/highlight';
import { registry } from '@/docs/previews/registry.generated';
import { SectionCode } from '@/specimens/section-code';
import { SpecimenNav } from '@/specimens/specimen-nav';
import { toCatalogue, type Section } from '@/specimens/sheets';

export const metadata: Metadata = { title: 'Components · Ora UI' };

const catalogue = toCatalogue(registry);
const sheets = catalogue.flatMap((category) => category.sheets);

async function SpecimenSection({ section }: { section: Section }) {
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
    <div className="flex flex-col gap-3">
      <h3 className="text-[15px] leading-6 font-medium text-gray-12">{section.title}</h3>
      <div className="overflow-hidden rounded-2xl border border-gray-a7">
        {row}
        {section.contrast && (
          <div data-contrast="high" className="border-t border-gray-a7">
            <p className="px-4 pt-4 text-xs text-gray-11 sm:px-8">High contrast</p>
            {row}
          </div>
        )}
        <SectionCode highlighted={highlighted} source={section.source} />
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <div className="lg:grid lg:h-[calc(100dvh-var(--header-height))] lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <aside className="hidden overflow-y-auto overscroll-contain px-3 py-4 lg:block">
        <SpecimenNav
          groups={catalogue.map(({ title, sheets }) => ({
            title,
            items: sheets.map(({ name, title }) => ({ name, title })),
          }))}
        />
      </aside>

      <div className="relative m-1 rounded-2xl border border-gray-a7 bg-gray-a2 lg:overflow-y-auto lg:overscroll-contain">
        <div className="mx-auto flex max-w-[760px] flex-col gap-24 px-4 py-12 sm:px-6">
          <header className="flex flex-col gap-1">
            <h1 className="text-xl leading-6 font-semibold tracking-[-0.01em] text-gray-12">
              Components
            </h1>
            <p className="text-[13px] leading-5 text-gray-11">
              Every component, in every variant and state.
            </p>
          </header>

          {sheets.map((sheet) => (
            <section
              key={sheet.name}
              id={sheet.name}
              aria-labelledby={`${sheet.name}-title`}
              className="flex scroll-mt-[calc(var(--header-height)+1rem)] flex-col gap-10 lg:scroll-mt-6"
            >
              <h2
                id={`${sheet.name}-title`}
                className="border-b border-gray-a7 pb-7 text-xl leading-6 font-semibold tracking-[-0.01em] text-gray-12"
              >
                {sheet.title}
              </h2>
              {sheet.sections.map((section) => (
                <SpecimenSection key={section.slug} section={section} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
