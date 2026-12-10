'use client';

import * as React from 'react';
import { cn } from '@/registry/lib/utils';

interface NavGroup {
  title: string;
  items: { name: string; title: string }[];
}

export function SpecimenNav({ groups }: { groups: NavGroup[] }) {
  const [active, setActive] = React.useState(groups[0]?.items[0]?.name);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: '0px 0px -66% 0px' }
    );
    for (const { items } of groups) {
      for (const { name } of items) {
        const section = document.getElementById(name);
        if (section) observer.observe(section);
      }
    }
    return () => observer.disconnect();
  }, [groups]);

  return (
    <nav aria-label="Components" className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-px">
          <div
            id={`nav-${group.title}`}
            className="px-2 py-1 text-[12px] leading-5 font-medium text-muted"
          >
            {group.title}
          </div>
          <ul aria-labelledby={`nav-${group.title}`} className="flex flex-col gap-px">
            {group.items.map(({ name, title }) => (
              <li key={name}>
                <a
                  href={`#${name}`}
                  aria-current={active === name ? 'true' : undefined}
                  className={cn(
                    'block rounded-md px-2 py-1 text-[14px] leading-5 font-medium text-secondary transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    active === name && 'bg-interactive text-primary'
                  )}
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
