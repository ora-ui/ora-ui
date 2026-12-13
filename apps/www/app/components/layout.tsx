import { source } from '@/docs/lib/source';
import type { ReactNode } from 'react';
import { DocsSidebar } from '@/docs/components/docs-sidebar';
import { Rail } from '@/header/components/rail';

export default function ComponentsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid items-start px-4 grid-cols-[1fr] sm:px-5 lg:px-0 lg:grid-cols-[var(--sidebar-width)_1fr] p-0">
      <DocsSidebar tree={source.pageTree} />
      <Rail className="start-[calc(var(--layout-gutter)+var(--sidebar-width))]" />
      <div className="min-w-0 w-full pb-(--header-height)">{children}</div>
    </div>
  );
}
