import * as React from 'react';
import { cn } from '@/registry/lib/utils';

type CalloutVariant = 'default' | 'info' | 'warning';

const accentMap: Record<CalloutVariant, string | undefined> = {
  default: undefined,
  info: 'blue',
  warning: 'yellow',
};

interface CalloutProps extends React.ComponentProps<'div'> {
  variant?: CalloutVariant;
  title?: string;
  icon?: React.ReactNode;
}

function Callout({
  className,
  variant = 'default',
  title,
  icon,
  children,
  ...props
}: CalloutProps) {
  return (
    <div
      data-accent={accentMap[variant]}
      className={cn('my-6 rounded-lg border border-accent-a7 bg-accent-a3 px-4 py-3.5', className)}
      {...props}
    >
      {(icon || title) && (
        <div className="mb-2 flex items-center gap-2 font-medium text-accent-12">
          {icon}
          {title && <span>{title}</span>}
        </div>
      )}
      <div className="text-sm leading-relaxed text-accent-11">{children}</div>
    </div>
  );
}

export { Callout };
