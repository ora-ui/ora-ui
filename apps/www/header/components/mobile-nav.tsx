'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { XMarkIcon } from '@heroicons/react/16/solid';

import { source } from '@/docs';
import { toSections } from '@/docs/lib/sections';
import { primaryLinks } from '../lib/primary-links';
import { Button } from '@/registry/ui/button';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerPortal,
  DrawerPopup,
  DrawerTitle,
  DrawerTrigger,
  DrawerViewport,
} from '@/registry/ui/drawer';
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarItem,
} from '@/registry/ui/sidebar';

function MenuIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1" y="4" width="14" height="1.5" rx="0.75" fill="currentColor" />
      <rect x="1" y="10" width="14" height="1.5" rx="0.75" fill="currentColor" />
    </svg>
  );
}

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();
  const sections = toSections(source.pageTree);

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="down">
      <DrawerTrigger
        render={
          <button
            type="button"
            className="flex items-center justify-center rounded-md p-2 text-neutral-11 hover:text-neutral-12 transition-colors"
            aria-label="Open navigation menu"
          />
        }
      >
        <MenuIcon />
      </DrawerTrigger>

      <DrawerPortal>
        <DrawerBackdrop />
        <DrawerViewport>
          <DrawerPopup>
            <DrawerContent className="flex flex-col max-h-[90dvh]">
              <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
                <div className="absolute left-1/2 top-3 h-1 w-10 -translate-x-1/2 rounded-full bg-neutral-a6" />
                <DrawerTitle>Navigation</DrawerTitle>
                <DrawerClose
                  render={
                    <Button variant="ghost" size="icon-sm" aria-label="Close navigation menu" />
                  }
                >
                  <XMarkIcon />
                </DrawerClose>
              </div>

              <div className="overflow-y-auto pb-safe pb-6">
                <SidebarContent>
                  <SidebarGroup>
                    <SidebarGroupContent>
                      {primaryLinks.map((link) => (
                        <SidebarItem
                          key={link.href}
                          asChild
                          active={pathname === link.href}
                          onClick={() => setOpen(false)}
                        >
                          <Link href={link.href}>{link.label}</Link>
                        </SidebarItem>
                      ))}
                    </SidebarGroupContent>
                  </SidebarGroup>
                  {sections.map((section) => (
                    <SidebarGroup key={section.title}>
                      <SidebarGroupLabel>{section.title}</SidebarGroupLabel>
                      <SidebarGroupContent>
                        {section.pages.map((page) => (
                          <SidebarItem
                            key={page.url}
                            asChild
                            active={pathname === page.url}
                            onClick={() => setOpen(false)}
                          >
                            <Link href={page.url}>{page.name}</Link>
                          </SidebarItem>
                        ))}
                      </SidebarGroupContent>
                    </SidebarGroup>
                  ))}
                </SidebarContent>
              </div>
            </DrawerContent>
          </DrawerPopup>
        </DrawerViewport>
      </DrawerPortal>
    </Drawer>
  );
}
