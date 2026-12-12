'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { source } from '@/docs/lib/source';
import { toSections } from '@/docs/lib/sections';

import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarItem,
} from '@/registry/ui/sidebar';
import { ScrollArea } from '@/registry/ui/scroll-area';

interface DocsSidebarProps {
  tree: typeof source.pageTree;
}

export function DocsSidebar({ tree }: DocsSidebarProps) {
  const pathname = usePathname();

  const sections = toSections(tree);

  return (
    <nav className="hidden lg:flex flex-col sticky top-(--header-height) h-[calc(100dvh-var(--header-height))] mr-10">
      <div className="pointer-events-none absolute inset-x-0 -top-7 h-16 z-10 bg-linear-to-b from-background from-40% to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 -bottom-7 h-16 z-10 bg-linear-to-t from-background from-40% to-transparent" />
      <ScrollArea className="flex-1 **:data-[slot=scroll-area-scrollbar]:py-[calc(var(--sidebar-padding-block)+6px)]">
        <SidebarContent className="py-(--sidebar-padding-block)">
          {sections.map((section) => (
            <SidebarGroup key={section.title}>
              <SidebarGroupLabel>{section.title}</SidebarGroupLabel>
              <SidebarGroupContent>
                {section.pages.map((page) => {
                  const active = pathname === page.url;
                  return (
                    <SidebarItem key={page.url} asChild active={active}>
                      <Link href={page.url} aria-current={active ? 'page' : undefined}>
                        {page.name}
                      </Link>
                    </SidebarItem>
                  );
                })}
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </ScrollArea>
    </nav>
  );
}
