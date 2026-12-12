'use client';

import * as React from 'react';
import { CheckboxGroup as CheckboxGroupPrimitive } from '@base-ui/react/checkbox-group';

import { cn } from '@/registry/lib/utils';

interface CheckboxGroupContextValue {
  variant?: 'solid' | 'surface';
}

const CheckboxGroupContext = React.createContext<CheckboxGroupContextValue>({});

/**
 * Slots: checkbox-group
 */
function CheckboxGroup({
  className,
  variant,
  ...props
}: CheckboxGroupPrimitive.Props & CheckboxGroupContextValue) {
  return (
    <CheckboxGroupContext.Provider value={{ variant }}>
      <CheckboxGroupPrimitive
        data-slot="checkbox-group"
        className={cn('flex flex-col gap-2', className)}
        {...props}
      />
    </CheckboxGroupContext.Provider>
  );
}

export { CheckboxGroup, CheckboxGroupContext };
