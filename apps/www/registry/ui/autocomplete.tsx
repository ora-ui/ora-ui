'use client';

import * as React from 'react';
import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete';
import { CaretDownIcon, XIcon } from '@phosphor-icons/react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/registry/lib/utils';
import { InputGroup, InputGroupButton } from '@/registry/ui/input-group';
import { inputVariants } from '@/registry/ui/input';

type AutocompleteVariant = 'soft' | 'surface' | 'solid';
type AutocompleteDensity = 'none' | 'compact' | 'comfortable';

interface AutocompleteContextValue {
  variant: AutocompleteVariant;
  density: AutocompleteDensity;
}

const AutocompleteContext = React.createContext<AutocompleteContextValue>({
  variant: 'soft',
  density: 'comfortable',
});

const densityPad: Record<AutocompleteDensity, string> = {
  none: 'p-0',
  compact: 'p-0.5',
  comfortable: 'p-1',
};

const autocompleteInputGroupVariants = cva(
  [
    'has-[[data-slot=autocomplete-input]:focus-visible]:border-neutral-8 has-[[data-slot=autocomplete-input]:focus-visible]:outline-2 has-[[data-slot=autocomplete-input]:focus-visible]:outline-neutral-8',
    'has-[button]:pr-1',
  ],
  {
    variants: {
      variant: {
        surface: 'bg-neutral-a2 border-neutral-a7',
        outline: 'border-neutral-a7 shadow-2xs',
        soft: 'bg-neutral-a3 border-transparent',
      },
    },
    defaultVariants: {
      variant: 'surface',
    },
  }
);

const Autocomplete = AutocompletePrimitive.Root;

function AutocompleteInputGroup({
  className,
  variant = 'surface',
  ...props
}: AutocompletePrimitive.InputGroup.Props & VariantProps<typeof autocompleteInputGroupVariants>) {
  return (
    <AutocompletePrimitive.InputGroup
      data-slot="autocomplete-input-group"
      data-variant={variant}
      render={<InputGroup />}
      className={cn(autocompleteInputGroupVariants({ variant }), className)}
      {...props}
    />
  );
}

function AutocompleteInput({ className, ...props }: AutocompletePrimitive.Input.Props) {
  return (
    <AutocompletePrimitive.Input
      data-slot="autocomplete-input"
      className={cn(
        inputVariants(),
        'h-full min-w-0 flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:outline-0 aria-invalid:outline-0',
        className
      )}
      {...props}
    />
  );
}

function AutocompleteTrigger({ children, ...props }: AutocompletePrimitive.Trigger.Props) {
  return (
    <AutocompletePrimitive.Trigger
      data-slot="autocomplete-trigger"
      render={<InputGroupButton variant="ghost" size="icon-xs" />}
      aria-label={children ? undefined : 'Open popup'}
      {...props}
    >
      {children ?? <AutocompleteIcon />}
    </AutocompletePrimitive.Trigger>
  );
}

function AutocompleteIcon({ className, ...props }: AutocompletePrimitive.Icon.Props) {
  return (
    <AutocompletePrimitive.Icon
      data-slot="autocomplete-icon"
      render={<CaretDownIcon className={cn('pointer-events-none', className)} />}
      {...props}
    />
  );
}

function AutocompleteClear({ children, ...props }: AutocompletePrimitive.Clear.Props) {
  return (
    <AutocompletePrimitive.Clear
      data-slot="autocomplete-clear"
      render={<InputGroupButton variant="ghost" size="icon-xs" />}
      aria-label={children ? undefined : 'Clear input'}
      {...props}
    >
      {children ?? <XIcon className="pointer-events-none" />}
    </AutocompletePrimitive.Clear>
  );
}

const AutocompleteValue = AutocompletePrimitive.Value;

const autocompleteContentBaseStyles = [
  'group/autocomplete-content relative isolate z-50 flex max-h-(--available-height) w-(--anchor-width) min-w-36 max-w-(--available-width) origin-(--transform-origin) flex-col overflow-hidden rounded-md bg-panel text-theme-12 shadow-md ring-1 ring-neutral-a6 duration-100',
  'data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
  'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
] as const;

function AutocompleteContent({
  className,
  children,
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  variant = 'soft',
  density = 'comfortable',
  ...props
}: AutocompletePrimitive.Popup.Props &
  Pick<AutocompletePrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> & {
    variant?: AutocompleteVariant;
    density?: AutocompleteDensity;
  }) {
  return (
    <AutocompleteContext.Provider value={{ variant, density }}>
      <AutocompletePrimitive.Portal>
        <AutocompletePrimitive.Positioner
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          className="isolate z-50"
        >
          <AutocompletePrimitive.Popup
            data-slot="autocomplete-content"
            data-variant={variant}
            data-density={density}
            className={cn(autocompleteContentBaseStyles, className)}
            {...props}
          >
            {children}
          </AutocompletePrimitive.Popup>
        </AutocompletePrimitive.Positioner>
      </AutocompletePrimitive.Portal>
    </AutocompleteContext.Provider>
  );
}

function AutocompleteList({
  className,
  density: densityProp,
  ...props
}: AutocompletePrimitive.List.Props & { density?: AutocompleteDensity }) {
  const context = React.useContext(AutocompleteContext);
  const density = densityProp ?? context.density;
  return (
    <AutocompletePrimitive.List
      data-slot="autocomplete-list"
      className={cn(
        'min-h-0 flex-1 scroll-py-1 overflow-x-hidden overflow-y-auto overscroll-contain outline-none data-empty:p-0',
        densityPad[density],
        className
      )}
      {...props}
    />
  );
}

const itemHighlight: Record<AutocompleteVariant, string> = {
  soft: 'data-highlighted:bg-theme-a3 data-highlighted:text-[color:color-mix(in_oklab,var(--theme-11),var(--theme-12)_15%)]',
  surface:
    'data-highlighted:bg-theme-a2 data-highlighted:inset-ring data-highlighted:inset-ring-theme-a6 data-highlighted:text-theme-11',
  solid:
    'data-highlighted:bg-theme-9 data-highlighted:text-theme-contrast data-highlighted:**:text-theme-contrast',
};

function AutocompleteItem({
  className,
  variant: variantProp,
  ...props
}: AutocompletePrimitive.Item.Props & {
  variant?: AutocompleteVariant;
}) {
  const context = React.useContext(AutocompleteContext);
  const variant = variantProp ?? context.variant;

  return (
    <AutocompletePrimitive.Item
      data-slot="autocomplete-item"
      data-variant={variant}
      className={cn(
        'relative flex h-7 w-full cursor-default items-center gap-1.5 px-1.5 text-sm text-neutral-12 outline-hidden select-none',
        'rounded-(--menu-item-radius)',
        itemHighlight[variant],
        'data-disabled:pointer-events-none data-disabled:opacity-50',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

function AutocompleteRow({ className, ...props }: AutocompletePrimitive.Row.Props) {
  return (
    <AutocompletePrimitive.Row data-slot="autocomplete-row" className={className} {...props} />
  );
}

function AutocompleteGroup({ className, ...props }: AutocompletePrimitive.Group.Props) {
  return (
    <AutocompletePrimitive.Group
      data-slot="autocomplete-group"
      className={cn('scroll-my-1', className)}
      {...props}
    />
  );
}

function AutocompleteLabel({ className, ...props }: AutocompletePrimitive.GroupLabel.Props) {
  return (
    <AutocompletePrimitive.GroupLabel
      data-slot="autocomplete-label"
      className={cn('px-1.5 py-1 text-xs text-neutral-11', className)}
      {...props}
    />
  );
}

function AutocompleteSeparator({ className, ...props }: AutocompletePrimitive.Separator.Props) {
  return (
    <AutocompletePrimitive.Separator
      data-slot="autocomplete-separator"
      className={cn('pointer-events-none -mx-1 my-1 h-px bg-neutral-a6', className)}
      {...props}
    />
  );
}

function AutocompleteEmpty({ className, ...props }: AutocompletePrimitive.Empty.Props) {
  return (
    <AutocompletePrimitive.Empty
      data-slot="autocomplete-empty"
      className={cn('px-2 py-3 text-center text-sm text-neutral-11 empty:m-0 empty:p-0', className)}
      {...props}
    />
  );
}

function AutocompleteStatus({ className, ...props }: AutocompletePrimitive.Status.Props) {
  return (
    <AutocompletePrimitive.Status
      data-slot="autocomplete-status"
      className={cn('px-2 py-1.5 text-xs text-neutral-11 empty:m-0 empty:p-0', className)}
      {...props}
    />
  );
}

const AutocompleteCollection = AutocompletePrimitive.Collection;

export {
  Autocomplete,
  AutocompleteClear,
  AutocompleteCollection,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteIcon,
  AutocompleteInput,
  AutocompleteInputGroup,
  AutocompleteItem,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteRow,
  AutocompleteSeparator,
  AutocompleteStatus,
  AutocompleteTrigger,
  AutocompleteValue,
  autocompleteInputGroupVariants,
};
