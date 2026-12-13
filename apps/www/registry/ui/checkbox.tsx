'use client';

import * as React from 'react';
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';
import { CheckboxGroupContext } from './checkbox-group';

/**
 * Slots: checkbox, checkbox-indicator
 */
const checkboxVariants = cva(
  'group/checkbox relative flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors',
  {
    variants: {
      variant: {
        solid:
          'border-neutral-a7 bg-neutral-a3 text-theme-11 data-checked:border-none data-checked:bg-theme-9 data-checked:text-theme-contrast',
        surface: 'border-neutral-a7 bg-neutral-a3 text-theme-11',
      },
    },
    defaultVariants: {
      variant: 'solid',
    },
  }
);

function Checkbox({
  className,
  variant,
  indeterminate,
  ...props
}: Omit<CheckboxPrimitive.Root.Props, 'color'> &
  VariantProps<typeof checkboxVariants> & {
    indeterminate?: boolean;
  }) {
  const ctx = React.useContext(CheckboxGroupContext);
  const resolvedVariant = variant ?? ctx.variant ?? 'solid';

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-variant={resolvedVariant}
      indeterminate={indeterminate}
      className={cn(
        checkboxVariants({ variant: resolvedVariant }),
        'data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'focus-visible:outline-2 data-[variant=solid]:focus-visible:outline-offset-2 focus-visible:outline-neutral-8',
        resolvedVariant === 'solid' &&
          'data-checked:focus-visible:outline-theme-8 data-indeterminate:focus-visible:outline-theme-8',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-current [&_svg]:size-3"
      >
        {indeterminate ? <MinusIcon /> : <CheckIcon weight="bold" />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox, checkboxVariants };
