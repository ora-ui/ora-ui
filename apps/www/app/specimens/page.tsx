import type { Metadata } from 'next';
import { highlight } from 'fumadocs-core/highlight';
import { registry } from '@/docs/previews/registry.generated';
import { SectionCode } from '@/specimens/section-code';
import { toSheets, type Section } from '@/specimens/sheets';

export const metadata: Metadata = { title: 'Components · Ora UI' };

const sheets = toSheets(registry);

async function SpecimenSection({ section }: { section: Section }) {
  const highlighted = await highlight(section.source, {
    lang: 'tsx',
    themes: { light: 'github-light-default', dark: 'github-dark' },
  });
  const captioned = section.specimens.length > 1;

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-medium text-secondary">{section.title}</h3>
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="flex min-h-40 flex-wrap items-center justify-center gap-x-10 gap-y-8 p-8">
          {section.specimens.map(({ name, label, Component }) => (
            <figure key={name} className="flex min-w-0 grow flex-col items-center gap-3">
              <Component />
              {captioned && <figcaption className="text-xs text-muted">{label}</figcaption>}
            </figure>
          ))}
        </div>
        <SectionCode highlighted={highlighted} source={section.source} />
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-6xl gap-12 px-6 py-12">
      <nav
        aria-label="Components"
        className="sticky top-[calc(var(--header-height)+3rem)] hidden max-h-[calc(100dvh-var(--header-height)-6rem)] w-40 shrink-0 self-start overflow-y-auto overscroll-contain lg:block"
      >
        <ul className="flex flex-col gap-1 text-sm">
          {sheets.map((sheet) => (
            <li key={sheet.name}>
              <a href={`#${sheet.name}`} className="text-secondary hover:text-primary">
                {sheet.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-24">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-primary">Components</h1>
          <p className="text-secondary">Every component, in every variant and state.</p>
        </header>

        {sheets.map((sheet) => (
          <section
            key={sheet.name}
            id={sheet.name}
            aria-labelledby={`${sheet.name}-title`}
            className="flex scroll-mt-[calc(var(--header-height)+2rem)] flex-col gap-10"
          >
            <h2 id={`${sheet.name}-title`} className="text-xl font-semibold text-primary">
              {sheet.title}
            </h2>
            {sheet.sections.map((section) => (
              <SpecimenSection key={section.slug} section={section} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
