/**
 * Slots: radio-group, radio-group-item, radio-group-indicator
 */

'use client';

import * as React from 'react';
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

const radioVariants = cva(
  'group/radio relative flex aspect-square size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
  {
    variants: {
      variant: {
        solid: 'border-neutral-a7 bg-transparent data-checked:border-none data-checked:bg-theme-9',
        surface:
          'border-neutral-a7 bg-neutral-a3 data-checked:border-none data-checked:bg-neutral-a5',
      },
    },
    defaultVariants: {
      variant: 'solid',
    },
  }
);

function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn('flex flex-col gap-2', className)}
      {...props}
    />
  );
}

function RadioGroupItem({
  className,
  variant = 'solid',
  ...props
}: RadioPrimitive.Root.Props & VariantProps<typeof radioVariants>) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      data-variant={variant}
      className={cn(
        radioVariants({ variant }),
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-8',
        'data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'aria-invalid:border-destructive-a7 aria-invalid:data-checked:bg-destructive-9',
        variant === 'solid' && 'data-checked:focus-visible:outline-theme-8',
        className
      )}
      {...props}
    >
      <RadioPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="flex size-4 items-center justify-center text-current"
      >
        <span className="size-2 rounded-full bg-theme-contrast" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  );
}

export { RadioGroup, RadioGroupItem, radioVariants };
