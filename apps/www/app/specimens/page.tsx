import type { Metadata } from 'next';
import { registry } from '@/docs/previews/registry.generated';
import { ExampleCard } from '@/docs/components/example-card';
import { SpecimenNav } from '@/specimens/specimen-nav';
import { toCatalogue, type Section } from '@/specimens/sheets';

export const metadata: Metadata = { title: 'Components · Ora UI' };

const catalogue = toCatalogue(registry);
const sheets = catalogue.flatMap((category) => category.sheets);

function SpecimenSection({ section }: { section: Section }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-[15px] leading-6 font-medium text-gray-12">{section.title}</h3>
      <ExampleCard section={section} />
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
