'use client';

import NextLink from 'next/link';
import { usePathname } from 'next/navigation';

import { Logo } from '../assets/logo';
import { cn } from '@/registry/lib/utils';
import { buttonVariants } from '@/registry/ui/button';
import { Link } from '@/registry/ui/link';
import { Separator } from '@/registry/ui/separator';
import { MobileNav } from './mobile-nav';
import { ModeSwitcher } from './mode-switcher';
import { primaryLinks } from '../lib/primary-links';

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function HeaderDesktopActions() {
  return (
    <div className="hidden lg:flex items-center gap-2 pr-6">
      <a
        href="https://github.com/ora-ui/ora-ui"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants({
            variant: 'ghost',
            size: 'icon',
            className: 'flex items-center justify-center rounded-md',
          })
        )}
        aria-label="GitHub"
      >
        <GitHubIcon />
      </a>
      <Separator orientation="vertical" className="h-4 my-auto" />
      <ModeSwitcher />
    </div>
  );
}

function HeaderMobileActions() {
  return (
    <div className="flex lg:hidden items-center gap-1 pr-4">
      <MobileNav />
      <ModeSwitcher />
    </div>
  );
}

// Full-screen pages that bring their own navigation.
const BARE_ROUTES = ['/lab/landing'];

export function Header() {
  const pathname = usePathname();
  if (BARE_ROUTES.includes(pathname)) return null;
  return (
    <header className="sticky top-0 flex justify-between h-(--header-height) items-center w-full pl-4 lg:pl-7 z-50 bg-background border-b border-dashed border-neutral-a6/50">
      <NextLink href="/">
        <Logo />
      </NextLink>
      <div className="hidden lg:flex items-center gap-8">
        <nav aria-label="Primary navigation" className="flex items-center gap-6 text-sm">
          {primaryLinks.map((link) => (
            <Link key={link.href} render={<NextLink href={link.href} />}>
              {link.label}
            </Link>
          ))}
        </nav>
        <HeaderDesktopActions />
      </div>
      <HeaderMobileActions />
    </header>
  );
}
