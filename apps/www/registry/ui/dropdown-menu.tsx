'use client';

import * as React from 'react';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';

import { cn } from '@/registry/lib/utils';
import { CheckIcon, CaretRightIcon as ChevronRightIcon } from '@phosphor-icons/react';

type DropdownVariant = 'soft' | 'surface' | 'solid';

interface DropdownMenuContextValue {
  variant: DropdownVariant;
  theme?: string;
}

const DropdownMenuContext = React.createContext<DropdownMenuContextValue>({
  variant: 'soft',
});

function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}
function DropdownMenuPortal({ ...props }: MenuPrimitive.Portal.Props) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />;
}
function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}
function DropdownMenuContent({
  align = 'start',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 4,
  variant = 'soft',
  'data-theme': theme,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<MenuPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> & {
    variant?: DropdownVariant;
    'data-theme'?: string;
  }) {
  return (
    <DropdownMenuContext.Provider value={{ variant, theme }}>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner
          className="isolate z-50 outline-none"
          align={align}
          alignOffset={alignOffset}
          side={side}
          sideOffset={sideOffset}
        >
          <MenuPrimitive.Popup
            data-slot="dropdown-menu-content"
            data-variant={variant}
            data-theme={theme}
            className={cn(menuContentBaseStyles, className)}
            {...props}
          />
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </DropdownMenuContext.Provider>
  );
}
function DropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}
function DropdownMenuLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn('px-1.5 py-1 text-xs text-theme-11 data-inset:pl-7', className)}
      {...props}
    />
  );
}
const menuContentBaseStyles = [
  'z-50 max-h-(--available-height) min-w-40 max-w-96 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-md bg-panel p-1 text-theme-12 shadow-md ring-1 ring-neutral-a6 duration-100 outline-none',
  'data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
  'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
  'data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95',
] as const;

const itemHighlight = {
  soft: {
    default:
      'focus:bg-theme-a3 focus:text-[color:color-mix(in_oklab,var(--theme-11),var(--theme-12)_15%)] focus:**:text-[color:color-mix(in_oklab,var(--theme-11),var(--theme-12)_15%)]',
    destructive:
      'focus:bg-destructive-a3 focus:text-[color:color-mix(in_oklab,var(--destructive-11),var(--destructive-12)_15%)] focus:**:text-[color:color-mix(in_oklab,var(--destructive-11),var(--destructive-12)_15%)]',
  },
  surface: {
    default:
      'focus:bg-theme-a2 focus:inset-ring focus:inset-ring-theme-a6 focus:text-theme-11 focus:**:text-theme-11',
    destructive:
      'focus:bg-destructive-a2 focus:inset-ring focus:inset-ring-destructive-a6 focus:text-destructive-11 focus:**:text-destructive-11',
  },
  solid: {
    default: 'focus:bg-theme-9 focus:text-theme-contrast focus:**:text-theme-contrast',
    destructive:
      'focus:bg-destructive-9 focus:text-destructive-contrast focus:**:text-destructive-contrast',
  },
} as const;

const subTriggerHighlight: Record<DropdownVariant, string> = {
  soft: 'focus:bg-theme-a3 focus:text-[color:color-mix(in_oklab,var(--theme-11),var(--theme-12)_15%)] data-popup-open:bg-theme-a3 data-popup-open:text-[color:color-mix(in_oklab,var(--theme-11),var(--theme-12)_15%)] data-open:bg-theme-a3 data-open:text-[color:color-mix(in_oklab,var(--theme-11),var(--theme-12)_15%)]',
  surface:
    'focus:bg-theme-a2 focus:inset-ring focus:inset-ring-theme-a6 focus:text-theme-11 data-popup-open:bg-theme-a2 data-popup-open:inset-ring data-popup-open:inset-ring-theme-a6 data-popup-open:text-theme-11 data-open:bg-theme-a2 data-open:inset-ring data-open:inset-ring-theme-a6 data-open:text-theme-11',
  solid:
    'focus:bg-theme-9 focus:text-theme-contrast data-popup-open:bg-theme-9 data-popup-open:text-theme-contrast data-open:bg-theme-9 data-open:text-theme-contrast',
};

const menuItemBaseStyles = [
  'relative flex cursor-default items-center gap-1.5 rounded-(--menu-item-radius) px-3 py-0.75 text-sm text-neutral-12 outline-hidden select-none',
  'data-inset:pl-7',
  'data-disabled:pointer-events-none data-disabled:opacity-50',
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
] as const;

function DropdownMenuItem({
  className,
  inset,
  variant = 'default',
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean;
  variant?: 'default' | 'destructive';
}) {
  const { variant: menuVariant } = React.useContext(DropdownMenuContext);

  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        'group/dropdown-menu-item',
        menuItemBaseStyles,
        itemHighlight[menuVariant][variant],
        className
      )}
      {...props}
    />
  );
}
function DropdownMenuSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />;
}
function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(DropdownMenuContext);

  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(menuItemBaseStyles, subTriggerHighlight[menuVariant], className)}
      {...props}
    >
      {children}
      <ChevronRightIcon className="cn-rtl-flip ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  );
}
function DropdownMenuSubContent({
  align = 'start',
  alignOffset = -3,
  side = 'right',
  sideOffset = 0,
  className,
  ...props
}: Omit<React.ComponentProps<typeof DropdownMenuContent>, 'variant'>) {
  const { variant, theme } = React.useContext(DropdownMenuContext);
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      variant={variant}
      data-theme={theme}
      className={cn('w-auto min-w-24', className)}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  );
}
function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(DropdownMenuContext);

  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        'relative flex cursor-default items-center gap-1.5 rounded-(--menu-item-radius) py-1 pr-8 pl-1.5 text-sm text-neutral-12 outline-hidden select-none data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
        itemHighlight[menuVariant].default,
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  );
}
function DropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}
function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(DropdownMenuContext);

  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        'relative flex cursor-default items-center gap-1.5 rounded-(--menu-item-radius) py-1 pr-8 pl-1.5 text-sm text-neutral-12 outline-hidden select-none data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
        itemHighlight[menuVariant].default,
        className
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  );
}
function DropdownMenuSeparator({
  className,
  inset,
  ...props
}: MenuPrimitive.Separator.Props & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      data-inset={inset}
      className={cn('-mx-1 my-1 h-px bg-neutral-a6 data-inset:mx-0', className)}
      {...props}
    />
  );
}
function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        'ml-auto pl-4 text-xs tracking-widest text-theme-11 group-focus/dropdown-menu-item:text-inherit',
        className
      )}
      {...props}
    />
  );
}
export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
