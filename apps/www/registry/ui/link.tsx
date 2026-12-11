import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';

const linkVariants = cva(
  'decoration-1 decoration-accent-11 underline-offset-[calc(.025em+2px)] focus-visible:outline-2 focus-visible:outline-gray-8 rounded-xs data-accent:text-accent-11',
  {
    variants: {
      underline: {
        always: 'underline',
        hover: 'no-underline hover:underline',
        none: 'no-underline',
      },
    },
    defaultVariants: {
      underline: 'hover',
    },
  }
);

type LinkProps = useRender.ComponentProps<'a'> & VariantProps<typeof linkVariants>;

function Link({ className, underline, render, ...props }: LinkProps) {
  return useRender({
    defaultTagName: 'a',
    props: mergeProps<'a'>(
      {
        className: cn(linkVariants({ underline, className })),
        ...({
          'data-slot': 'link',
        } as React.HTMLAttributes<HTMLAnchorElement>),
      },
      props
    ),
    render,
    state: { slot: 'link' },
  });
}

export { Link, linkVariants };
