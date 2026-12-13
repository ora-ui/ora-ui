import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

const textareaVariants = cva(
  'w-full min-h-16 rounded-md px-3 py-3 text-base text-neutral-12 transition-colors outline-none placeholder:text-neutral-11 focus-visible:ring-[3px] focus-visible:ring-neutral-8/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive-9 aria-invalid:ring-[3px] aria-invalid:ring-destructive-a5 md:text-sm',
  {
    variants: {
      variant: {
        surface: 'border border-neutral-a7 bg-neutral-a3/50 focus-visible:border-neutral-8',
        outline: 'border border-neutral-a7 shadow-2xs focus-visible:border-neutral-8',
        soft: 'bg-neutral-a3 focus-visible:ring-neutral-8',
      },
      autoResize: {
        true: 'field-sizing-content resize-none',
        false: 'resize-y',
      },
    },
    defaultVariants: {
      variant: 'surface',
      autoResize: true,
    },
  }
);

function Textarea({
  className,
  variant,
  autoResize,
  ...props
}: React.ComponentProps<'textarea'> & VariantProps<typeof textareaVariants>) {
  return (
    <textarea
      data-slot="textarea"
      data-variant={variant}
      className={cn(textareaVariants({ variant, autoResize, className }))}
      {...props}
    />
  );
}

export { Textarea, textareaVariants };
