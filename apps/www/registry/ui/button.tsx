'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

const buttonVariants = cva(
  "group/button inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-dynamic text-sm text-accent-11 font-medium select-none bg-clip-padding disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3 shrink-0 [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-accent-8 aria-expanded:data-[icon=inline-start]:pl-7! data-[slot=select-trigger]:font-normal",
  {
    variants: {
      variant: {
        solid:
          'bg-accent-9 text-accent-contrast hover:bg-accent-10 active:bg-accent-10 aria-expanded:bg-accent-10 focus-visible:outline-accent-8 focus-visible:outline-offset-2',
        outline:
          'border border-accent-a7 bg-transparent hover:bg-accent-a2 active:bg-accent-a3 aria-expanded:bg-accent-a2',
        surface:
          'border border-accent-a7 bg-accent-a2 hover:border-accent-a8 active:bg-accent-a3 aria-expanded:border-accent-a8',
        soft: 'bg-accent-a3 hover:bg-accent-a4 active:bg-accent-a5 aria-expanded:bg-accent-a4',
        ghost: 'hover:bg-accent-a3 active:bg-accent-a4 aria-expanded:bg-accent-a4',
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

type Theme = 'gray' | 'accent' | 'destructive' | (string & {});

interface ButtonProps extends ButtonPrimitive.Props, VariantProps<typeof buttonVariants> {
  theme?: Theme;
}

function Button({
  className,
  variant = 'solid',
  theme = 'gray',
  size = 'md',
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      data-theme={theme !== 'gray' ? theme : undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
