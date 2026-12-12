import { source } from '@/docs/lib/source';
import { getMDXComponents } from '@/docs/components/mdx';
import { TableOfContents } from '@/docs/components/table-of-contents';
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
      <div className="flex w-full max-w-3xl flex-col mx-auto gap-6 py-8 sm:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">{page.data.title}</h1>
          {page.data.description && (
            <p className="text-base text-gray-11">{page.data.description}</p>
          )}
        </div>
        <div className="w-full flex-1">
          <MDX components={getMDXComponents()} />
        </div>
      </div>
      <div className="hidden xl:block">
        <TableOfContents toc={page.data.toc} />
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
