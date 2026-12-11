/**
 * Slots: kbd, kbd-group
 */

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

const kbdVariants = cva(
  "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm px-1 font-sans text-xs text-gray-12 font-medium select-none in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        ghost: 'bg-transparent text-gray-11 focus-visible:outline-2 focus-visible:outline-gray-8',
        soft: 'bg-gray-a3 text-gray-11 focus-visible:outline-2 focus-visible:outline-gray-8',
        surface:
          'bg-gray-a3 text-gray-11 shadow-[0_1px_0_var(--gray-a6)] focus-visible:outline-2 focus-visible:outline-gray-8',
      },
    },
    defaultVariants: {
      variant: 'soft',
    },
  }
);

function Kbd({
  className,
  variant,
  ...props
}: React.ComponentProps<'kbd'> & VariantProps<typeof kbdVariants>) {
  return <kbd data-slot="kbd" className={cn(kbdVariants({ variant }), className)} {...props} />;
}

function KbdGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <kbd
      data-slot="kbd-group"
      className={cn('inline-flex items-center gap-1 shadow-none', className)}
      {...props}
    />
  );
}

export { Kbd, KbdGroup, kbdVariants };
