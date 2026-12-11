import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

/**
 * Slots: badge
 */
const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[min(var(--radius),max(8px,calc(var(--radius)-10px)))] border border-transparent whitespace-nowrap font-medium text-accent-11 focus-visible:outline-2 focus-visible:outline-gray-8 [&>svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        solid: 'bg-gray-12 text-gray-1 focus-visible:outline-gray-8 focus-visible:outline-offset-2',
        soft: 'bg-accent-a3',
        outline: 'border-gray-a7 bg-transparent',
        surface: 'border-gray-a7 bg-accent-a3/40',
      },
      size: {
        default: 'min-w-4.5 h-5 px-1.5 text-xs',
        icon: 'size-5 p-0 text-xs',
      },
      theme: {
        gray: '',
        accent: '',
        destructive: '',
        warning: '',
        success: '',
      },
    },
    defaultVariants: {
      variant: 'soft',
      size: 'default',
      theme: 'gray',
    },
  }
);

function Badge({
  className,
  variant = 'soft',
  size = 'default',
  theme = 'gray',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>(
      {
        className: cn(badgeVariants({ variant, size, theme }), className),
        ...({
          'data-slot': 'badge',
          'data-variant': variant,
          'data-theme': theme !== 'gray' ? theme : undefined,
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
