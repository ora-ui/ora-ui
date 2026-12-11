'use client';

import * as React from 'react';
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';
import { CheckboxGroupContext } from './checkbox-group';

type CheckboxTheme = 'gray' | 'accent';

/**
 * Slots: checkbox, checkbox-indicator
 */
const checkboxVariants = cva(
  'group/checkbox relative flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors',
  {
    variants: {
      variant: {
        solid:
          'border-gray-a7 bg-gray-a3 text-accent-11 data-checked:border-none data-checked:bg-gray-12 data-checked:text-gray-1',
        surface:
          'border-gray-a7 bg-gray-a3 text-accent-11 data-checked:text-accent-11 data-checked:data-[theme=gray]:text-accent-12 data-indeterminate:text-accent-11 data-indeterminate:data-[theme="gray]:text-accent-12',
      },
      theme: {
        gray: '',
        accent: '',
      },
    },
    defaultVariants: {
      variant: 'solid',
      theme: 'gray',
    },
  }
);

function Checkbox({
  className,
  variant,
  theme,
  indeterminate,
  ...props
}: Omit<CheckboxPrimitive.Root.Props, 'color'> &
  VariantProps<typeof checkboxVariants> & {
    indeterminate?: boolean;
  }) {
  const ctx = React.useContext(CheckboxGroupContext);
  const resolvedVariant = variant ?? ctx.variant ?? 'solid';
  const resolvedTheme = (theme ?? ctx.theme ?? 'gray') as CheckboxTheme;

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      data-variant={resolvedVariant}
      data-theme={resolvedTheme !== 'gray' ? resolvedTheme : undefined}
      indeterminate={indeterminate}
      className={cn(
        checkboxVariants({ variant: resolvedVariant, theme: resolvedTheme }),
        'data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'focus-visible:outline-2 data-[variant=solid]:focus-visible:outline-offset-2 focus-visible:outline-gray-8',
        resolvedVariant === 'solid' &&
          'data-checked:focus-visible:outline-gray-8 data-indeterminate:focus-visible:outline-gray-8',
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
export type { CheckboxTheme };
