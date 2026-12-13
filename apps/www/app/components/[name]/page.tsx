import { source } from '@/docs/lib/source';
import { getMDXComponents } from '@/docs/components/mdx';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

type PageProps = {
  params: Promise<{ name: string }>;
};

export default async function Page(props: PageProps) {
  const params = await props.params;
  const page = source.getPage([params.name]);
  if (!page) notFound();

  const MDX = page.data.body;

  return (
    <div className="flex">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-8 sm:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{page.data.title}</h1>
          {page.data.description && (
            <p className="text-base text-neutral-11">{page.data.description}</p>
          )}
        </div>
        <div className="flow w-full flex-1">
          <MDX components={getMDXComponents()} />
        </div>
      </div>
    </div>
  );
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({ name: page.slugs[0] }));
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage([params.name]);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
  };
}
