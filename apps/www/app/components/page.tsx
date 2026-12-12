import { notFound, redirect } from 'next/navigation';
import { source } from '@/docs/lib/source';
import { firstPageUrl } from '@/docs/lib/sections';

export default function ComponentsIndex() {
  const url = firstPageUrl(source.pageTree);
  if (!url) notFound();
  redirect(url);
}
