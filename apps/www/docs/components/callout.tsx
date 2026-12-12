import * as React from 'react';
import { cn } from '@/registry/lib/utils';

type CalloutVariant = 'default' | 'info' | 'warning';

const themeMap: Record<CalloutVariant, string | undefined> = {
  default: undefined,
  info: 'accent',
  warning: 'warning',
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
      data-theme={themeMap[variant]}
      className={cn(
        'rounded-(--radius-panel) border border-theme-a7 bg-theme-a3 px-4 py-3.5',
        className
      )}
      {...props}
    >
      {(icon || title) && (
        <div className="mb-2 flex items-center gap-2 font-medium text-theme-12">
          {icon}
          {title && <span>{title}</span>}
        </div>
      )}
      <div className="flow text-sm leading-relaxed text-theme-11">{children}</div>
    </div>
  );
}

export { Callout };
