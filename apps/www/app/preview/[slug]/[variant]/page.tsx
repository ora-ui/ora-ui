import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEV_PAGES_ENABLED } from '@/lib/dev-pages';
import { registry } from '@/docs/previews/registry.generated';

type PageProps = {
  params: Promise<{ slug: string; variant: string }>;
};

export const metadata: Metadata = {
  robots: { index: false },
};

/* This route exists for tests/previews.spec.ts. */
export default async function Page(props: PageProps) {
  if (!DEV_PAGES_ENABLED) notFound();
  const { slug, variant } = await props.params;
  const preview = Object.hasOwn(registry, slug)
    ? registry[slug].exports.find((e) => e.value === variant)
    : undefined;
  if (!preview) notFound();

  const Preview = preview.component;

  return (
    <div data-preview-root className="flex w-full justify-center p-10">
      <Preview />
    </div>
  );
}
