import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

/**
 * Slots: badge
 */
const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[min(var(--radius),max(8px,calc(var(--radius)-10px)))] border border-transparent whitespace-nowrap font-medium text-theme-11 focus-visible:outline-2 focus-visible:outline-neutral-8 [&>svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        solid:
          'bg-neutral-12 text-neutral-1 focus-visible:outline-neutral-8 focus-visible:outline-offset-2',
        soft: 'bg-theme-a3',
        outline: 'border-neutral-a7 bg-transparent',
        surface: 'border-neutral-a7 bg-theme-a3/40',
      },
      size: {
        default: 'min-w-4.5 h-5 px-1.5 text-xs',
        icon: 'size-5 p-0 text-xs',
      },
    },
    defaultVariants: {
      variant: 'soft',
      size: 'default',
    },
  }
);

function Badge({
  className,
  variant = 'soft',
  size = 'default',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeVariants({ variant, size }), className),
        ...({
          'data-slot': 'badge',
          'data-variant': variant,
        } as React.HTMLAttributes<HTMLSpanElement>),
      },
      props
    ),
    render,
    state: {
      slot: 'badge',
      variant,
    },
  });
}

export { Badge, badgeVariants };
