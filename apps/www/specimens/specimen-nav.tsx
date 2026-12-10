'use client';

import * as React from 'react';
import { cn } from '@/registry/lib/utils';

export function SpecimenNav({ items }: { items: { name: string; title: string }[] }) {
  const [active, setActive] = React.useState(items[0]?.name);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: '0px 0px -66% 0px' }
    );
    for (const { name } of items) {
      const section = document.getElementById(name);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Components">
      <ul className="flex flex-col gap-px">
        {items.map(({ name, title }) => (
          <li key={name}>
            <a
              href={`#${name}`}
              aria-current={active === name ? 'true' : undefined}
              className={cn(
                'block rounded-md px-2 py-1 text-[13px] leading-5 font-medium text-secondary transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                active === name && 'bg-interactive text-primary'
              )}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
