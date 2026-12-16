import { notFound } from 'next/navigation';
import { DEV_PAGES_ENABLED } from '@/lib/dev-pages';

export default function LabLayout({ children }: { children: React.ReactNode }) {
  if (!DEV_PAGES_ENABLED) notFound();
  return children;
}
