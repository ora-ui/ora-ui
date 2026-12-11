'use client';

import { Toggle as TogglePrimitive } from '@base-ui/react/toggle';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

type Theme = 'gray' | 'accent' | (string & {});

const toggleVariants = cva(
  [
    'group/toggle inline-flex items-center justify-center gap-1 rounded-dynamic text-sm font-medium text-accent-11 whitespace-nowrap select-none bg-clip-padding disabled:pointer-events-none disabled:opacity-50',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    'focus-visible:outline-2 focus-visible:outline-accent-8',
    'aria-invalid:border-destructive-a7 aria-invalid:focus-visible:outline-destructive-a7',
  ],
  {
    variants: {
      variant: {
        soft: 'bg-transparent text-accent-11 hover:bg-accent-a3 hover:text-accent-11 aria-pressed:bg-accent-a4 aria-pressed:hover:bg-accent-a5 aria-pressed:text-accent-11 in-data-[slot=toggle-group]:hover:bg-transparent',
        outline:
          'border border-accent-a7 bg-transparent text-accent-11 hover:text-accent-12 hover:bg-accent-a2 aria-pressed:bg-transparent aria-pressed:hover:bg-accent-a2 aria-pressed:border-accent-8 aria-pressed:text-accent-12 data-[theme=accent]:aria-pressed:text-accent-11 in-data-[slot=toggle-group]:border-transparent',
        surface:
          'border border-accent-a7 bg-accent-a2 text-accent-11 hover:border-accent-a8 hover:text-accent-12 aria-pressed:bg-accent-a3 aria-pressed:text-accent-12 data-[theme=accent]:aria-pressed:text-accent-11 in-data-[slot=toggle-group]:bg-transparent in-data-[slot=toggle-group]:border-transparent in-data-[slot=toggle-group]:hover:border-transparent in-data-[slot=toggle-group]:hover:bg-transparent',
        ghost:
          'bg-transparent text-accent-11 hover:text-accent-12 aria-pressed:bg-transparent aria-pressed:text-accent-12 data-[theme=accent]:aria-pressed:text-accent-11',
        solid:
          'bg-transparent text-accent-11 hover:bg-accent-a3 hover:text-accent-12 aria-pressed:bg-accent-9 aria-pressed:text-accent-contrast aria-pressed:focus-visible:outline-accent-8 aria-pressed:focus-visible:outline-offset-2 in-data-[slot=toggle-group]:hover:bg-transparent',
        // For items sitting inside a filled container (e.g. a ToggleGroup with
        // a bg). Unpressed reads against the container; pressed reveals page bg.
        'on-solid':
          'bg-transparent text-accent-11 hover:text-accent-12 aria-pressed:bg-background aria-pressed:text-accent-12 aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-accent-8/30 data-[theme=accent]:aria-pressed:text-accent-11 group-data-[variant=solid]/toggle-group:text-accent-contrast/70 group-data-[variant=solid]/toggle-group:not-aria-pressed:hover:text-accent-contrast',
      },
      size: {
        sm: "h-7 min-w-7 gap-1.5 px-2 [&_svg:not([class*='size-'])]:size-3",
        md: 'h-7.5 min-w-7.5 px-2',
        lg: 'h-8.75 min-w-9 px-3.75',
      },
    },
    defaultVariants: {
      variant: 'soft',
      size: 'md',
    },
  }
);

function Toggle({
  className,
  variant = 'soft',
  size = 'md',
  theme = 'gray',
  pressed,
  ...props
}: TogglePrimitive.Props &
  VariantProps<typeof toggleVariants> & {
    theme?: Theme;
  }) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      data-theme={theme !== 'gray' && pressed ? theme : undefined}
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
