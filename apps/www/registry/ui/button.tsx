'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

const buttonVariants = cva(
  "group/button inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-dynamic text-sm text-theme-11 font-medium select-none bg-clip-padding disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3 shrink-0 [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-theme-8 aria-expanded:data-[icon=inline-start]:pl-7! data-[slot=select-trigger]:font-normal",
  {
    variants: {
      variant: {
        solid:
          'bg-theme-9 text-theme-contrast hover:bg-theme-10 active:bg-theme-10 aria-expanded:bg-theme-10 focus-visible:outline-theme-8 focus-visible:outline-offset-2',
        outline:
          'border border-theme-a7 bg-transparent hover:bg-theme-a2 active:bg-theme-a3 aria-expanded:bg-theme-a2',
        surface:
          'border border-theme-a7 bg-theme-a2 hover:border-theme-a8 active:bg-theme-a3 aria-expanded:border-theme-a8',
        soft: 'bg-theme-a3 hover:bg-theme-a4 active:bg-theme-a5 aria-expanded:bg-theme-a4',
        ghost: 'hover:bg-theme-a3 active:bg-theme-a4 aria-expanded:bg-theme-a4',
      },
      size: {
        sm: "h-7 gap-1.5 px-2 has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        md: 'h-7.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-9 px-4.5 has-[>svg]:px-4',
        icon: 'size-7.5',
        'icon-sm': 'size-7',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'solid',
      size: 'md',
    },
  }
);

type ButtonProps = ButtonPrimitive.Props & VariantProps<typeof buttonVariants>;

function Button({ className, variant = 'solid', size = 'md', ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
