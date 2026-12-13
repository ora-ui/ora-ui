import * as React from 'react';
import { cn } from '@/registry/lib/utils';

function Steps({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flow [counter-reset:step] ml-4 border-l border-neutral-a6 pl-8 [--flow-h3:32px]',
        '[&>h3]:relative',
        className
      )}
      {...props}
    />
  );
}

function Step({ className, ...props }: React.ComponentProps<'h3'>) {
  return (
    <h3
      className={cn(
        'text-base font-medium tracking-tight text-neutral-12',
        'before:[counter-increment:step] before:absolute before:-left-8.25 before:-translate-x-1/2',
        'before:flex before:size-7 before:items-center before:justify-center',
        'before:rounded-full before:border before:border-neutral-a7 before:bg-background',
        'before:font-mono before:text-sm before:font-semibold before:text-neutral-11',
        'before:content-[counter(step)]',
        className
      )}
      {...props}
    />
  );
}

export { Steps, Step };
