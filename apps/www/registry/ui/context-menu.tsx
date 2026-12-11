'use client';

import * as React from 'react';
import { ContextMenu as ContextMenuPrimitive } from '@base-ui/react/context-menu';

import { cn } from '@/registry/lib/utils';
import { CheckIcon, CaretRightIcon as ChevronRightIcon } from '@phosphor-icons/react';

type ContextMenuVariant = 'soft' | 'solid';

interface ContextMenuContextValue {
  variant: ContextMenuVariant;
  accent?: string;
}

const ContextMenuContext = React.createContext<ContextMenuContextValue>({
  variant: 'soft',
});

const menuContentBaseStyles = [
  'z-50 max-h-(--available-height) min-w-40 max-w-96 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-md bg-panel p-1 text-accent-12 shadow-md ring-1 ring-gray-a6 duration-100 outline-none',
  'data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
  'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
  'data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95',
] as const;

const itemHighlight = {
  soft: {
    default: 'focus:bg-accent-a4 focus:text-accent-12 focus:**:text-accent-12',
    destructive: 'focus:bg-destructive-a4 focus:text-destructive-12 focus:**:text-destructive-12',
  },
  solid: {
    default: 'focus:bg-accent-9 focus:text-accent-contrast focus:**:text-accent-contrast',
    destructive:
      'focus:bg-destructive-9 focus:text-destructive-contrast focus:**:text-destructive-contrast',
  },
} as const;

const menuItemBaseStyles = [
  'relative flex cursor-default items-center gap-1.5 rounded-(--menu-item-radius) px-3 py-0.75 text-sm text-gray-12 outline-hidden select-none',
  'data-inset:pl-7',
  'data-disabled:pointer-events-none data-disabled:opacity-50',
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
] as const;

const menuIndicatorItemBaseStyles =
  'relative flex cursor-default items-center gap-1.5 rounded-(--menu-item-radius) py-1 pr-8 pl-1.5 text-sm text-gray-12 outline-hidden select-none data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4';

function ContextMenu({ ...props }: ContextMenuPrimitive.Root.Props) {
  return <ContextMenuPrimitive.Root data-slot="context-menu" {...props} />;
}
function ContextMenuTrigger({ ...props }: ContextMenuPrimitive.Trigger.Props) {
  return <ContextMenuPrimitive.Trigger data-slot="context-menu-trigger" {...props} />;
}
function ContextMenuContent({
  align,
  alignOffset,
  side,
  sideOffset,
  variant = 'soft',
  'data-accent': accent,
  className,
  ...props
}: ContextMenuPrimitive.Popup.Props &
  Pick<ContextMenuPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> & {
    variant?: ContextMenuVariant;
    'data-accent'?: string;
  }) {
  return (
    <ContextMenuContext.Provider value={{ variant, accent }}>
      <ContextMenuPrimitive.Portal>
        <ContextMenuPrimitive.Positioner
          className="isolate z-50 outline-none"
          align={align}
          alignOffset={alignOffset}
          side={side}
          sideOffset={sideOffset}
        >
          <ContextMenuPrimitive.Popup
            data-slot="context-menu-content"
            data-variant={variant}
            data-accent={accent}
            className={cn(menuContentBaseStyles, className)}
            {...props}
          />
        </ContextMenuPrimitive.Positioner>
      </ContextMenuPrimitive.Portal>
    </ContextMenuContext.Provider>
  );
}
function ContextMenuGroup({ ...props }: ContextMenuPrimitive.Group.Props) {
  return <ContextMenuPrimitive.Group data-slot="context-menu-group" {...props} />;
}
function ContextMenuLabel({
  className,
  inset,
  ...props
}: ContextMenuPrimitive.GroupLabel.Props & {
  inset?: boolean;
}) {
  return (
    <ContextMenuPrimitive.GroupLabel
      data-slot="context-menu-label"
      data-inset={inset}
      className={cn('px-1.5 py-1 text-xs text-accent-11 data-inset:pl-7', className)}
      {...props}
    />
  );
}
function ContextMenuItem({
  className,
  inset,
  variant = 'default',
  ...props
}: ContextMenuPrimitive.Item.Props & {
  inset?: boolean;
  variant?: 'default' | 'destructive';
}) {
  const { variant: menuVariant } = React.useContext(ContextMenuContext);

  return (
    <ContextMenuPrimitive.Item
      data-slot="context-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        'group/context-menu-item',
        menuItemBaseStyles,
        itemHighlight[menuVariant][variant],
        className
      )}
      {...props}
    />
  );
}
function ContextMenuSub({ ...props }: ContextMenuPrimitive.SubmenuRoot.Props) {
  return <ContextMenuPrimitive.SubmenuRoot data-slot="context-menu-sub" {...props} />;
}
function ContextMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: ContextMenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(ContextMenuContext);

  return (
    <ContextMenuPrimitive.SubmenuTrigger
      data-slot="context-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        menuItemBaseStyles,
        menuVariant === 'solid'
          ? 'focus:bg-accent-9 focus:text-accent-contrast data-popup-open:bg-accent-9 data-popup-open:text-accent-contrast data-open:bg-accent-9 data-open:text-accent-contrast'
          : 'focus:bg-accent-a5 focus:text-accent-12 data-popup-open:bg-accent-a5 data-popup-open:text-accent-12 data-open:bg-accent-a5 data-open:text-accent-12',
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="cn-rtl-flip ml-auto" />
    </ContextMenuPrimitive.SubmenuTrigger>
  );
}
function ContextMenuSubContent({
  align = 'start',
  alignOffset = -3,
  side = 'inline-end',
  sideOffset = 0,
  className,
  ...props
}: Omit<React.ComponentProps<typeof ContextMenuContent>, 'variant'>) {
  const { variant, accent } = React.useContext(ContextMenuContext);
  return (
    <ContextMenuContent
      data-slot="context-menu-sub-content"
      variant={variant}
      data-accent={accent}
      className={cn('w-auto min-w-24', className)}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  );
}
function ContextMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: ContextMenuPrimitive.CheckboxItem.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(ContextMenuContext);

  return (
    <ContextMenuPrimitive.CheckboxItem
      data-slot="context-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        menuIndicatorItemBaseStyles,
        menuVariant === 'solid'
          ? 'focus:bg-accent-9 focus:text-accent-contrast focus:**:text-accent-contrast'
          : 'focus:bg-accent-a5 focus:text-accent-12 focus:**:text-accent-12',
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="context-menu-checkbox-item-indicator"
      >
        <ContextMenuPrimitive.CheckboxItemIndicator>
          <CheckIcon />
        </ContextMenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.CheckboxItem>
  );
}
function ContextMenuRadioGroup({ ...props }: ContextMenuPrimitive.RadioGroup.Props) {
  return <ContextMenuPrimitive.RadioGroup data-slot="context-menu-radio-group" {...props} />;
}
function ContextMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: ContextMenuPrimitive.RadioItem.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(ContextMenuContext);

  return (
    <ContextMenuPrimitive.RadioItem
      data-slot="context-menu-radio-item"
      data-inset={inset}
      className={cn(
        menuIndicatorItemBaseStyles,
        menuVariant === 'solid'
          ? 'focus:bg-accent-9 focus:text-accent-contrast focus:**:text-accent-contrast'
          : 'focus:bg-accent-a5 focus:text-accent-12 focus:**:text-accent-12',
        className
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="context-menu-radio-item-indicator"
      >
        <ContextMenuPrimitive.RadioItemIndicator>
          <CheckIcon />
        </ContextMenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </ContextMenuPrimitive.RadioItem>
  );
}
function ContextMenuSeparator({
  className,
  inset,
  ...props
}: ContextMenuPrimitive.Separator.Props & {
  inset?: boolean;
}) {
  return (
    <ContextMenuPrimitive.Separator
      data-slot="context-menu-separator"
      data-inset={inset}
      className={cn('-mx-1 my-1 h-px bg-gray-a6 data-inset:mx-0', className)}
      {...props}
    />
  );
}
function ContextMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn(
        'ml-auto pl-4 text-xs tracking-widest text-accent-11 group-focus/context-menu-item:text-inherit',
        className
      )}
      {...props}
    />
  );
}
export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuLabel,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
};
