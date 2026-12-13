import { notFound } from 'next/navigation';
import { PLAYGROUND_ENABLED } from '@/playground/lib/enabled';
import { RADIUS_INIT_SCRIPT } from '@/playground/lib/radius';
import { NavSidebar } from '@/playground/components/nav-sidebar';
import { Rail } from '@/header/components/rail';

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  if (!PLAYGROUND_ENABLED) notFound();

  return (
    <div className="flex h-[calc(100vh-var(--header-height))] w-full overflow-hidden overscroll-none sm:px-5 lg:px-0">
      <script dangerouslySetInnerHTML={{ __html: RADIUS_INIT_SCRIPT }} />
      <NavSidebar />
      <Rail className="start-[calc(var(--layout-gutter)+var(--sidebar-width))]" />
      {children}
    </div>
  );
}
