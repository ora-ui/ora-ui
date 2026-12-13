'use client';

import * as React from 'react';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { Menubar as MenubarPrimitive } from '@base-ui/react/menubar';
import { CheckIcon, CaretRightIcon as ChevronRightIcon } from '@phosphor-icons/react';

import { cn } from '@/registry/lib/utils';

type MenubarVariant = 'soft' | 'surface' | 'solid';
type MenubarOrientation = 'horizontal' | 'vertical';

interface MenubarContextValue {
  variant: MenubarVariant;
  theme?: string;
  orientation: MenubarOrientation;
}

const MenubarContext = React.createContext<MenubarContextValue>({
  variant: 'soft',
  orientation: 'horizontal',
});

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

const subTriggerHighlight: Record<MenubarVariant, string> = {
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

const menuIndicatorItemBaseStyles =
  'relative flex cursor-default items-center gap-1.5 rounded-(--menu-item-radius) py-1 pr-8 pl-1.5 text-sm text-neutral-12 outline-hidden select-none data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4';

function Menubar({
  className,
  variant = 'soft',
  orientation = 'horizontal',
  'data-theme': theme,
  ...props
}: MenubarPrimitive.Props & {
  variant?: MenubarVariant;
  'data-theme'?: string;
}) {
  return (
    <MenubarContext.Provider value={{ variant, theme, orientation }}>
      <MenubarPrimitive
        data-slot="menubar"
        data-variant={variant}
        data-theme={theme}
        orientation={orientation}
        className={cn(
          'flex w-fit items-center gap-0.5 rounded-md border border-neutral-a7 bg-neutral-a2 p-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
          className
        )}
        {...props}
      />
    </MenubarContext.Provider>
  );
}
function MenubarMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="menubar-menu" {...props} />;
}
function MenubarTrigger({
  className,
  variant,
  ...props
}: MenuPrimitive.Trigger.Props & {
  variant?: MenubarVariant;
}) {
  const root = React.useContext(MenubarContext);
  const resolvedVariant = variant ?? root.variant;

  return (
    <MenuPrimitive.Trigger
      data-slot="menubar-trigger"
      data-variant={resolvedVariant}
      className={cn(
        "inline-flex h-7.5 shrink-0 items-center justify-start gap-1.5 rounded-(--menu-item-radius) px-3 text-sm font-medium whitespace-nowrap text-neutral-12 select-none hover:bg-neutral-a4 focus-visible:outline-2 focus-visible:outline-theme-8 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
        resolvedVariant === 'solid'
          ? 'data-popup-open:bg-theme-9 data-popup-open:text-theme-contrast data-popup-open:hover:bg-theme-9'
          : 'data-popup-open:bg-theme-a4 data-popup-open:text-theme-12',
        className
      )}
      {...props}
    />
  );
}
function MenubarContent({
  align,
  alignOffset = 0,
  side,
  sideOffset = 4,
  variant,
  'data-theme': theme,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<MenuPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> & {
    variant?: MenubarVariant;
    'data-theme'?: string;
  }) {
  const root = React.useContext(MenubarContext);
  const resolvedVariant = variant ?? root.variant;
  const resolvedTheme = theme ?? root.theme;
  const vertical = root.orientation === 'vertical';

  return (
    <MenubarContext.Provider value={{ ...root, variant: resolvedVariant, theme: resolvedTheme }}>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner
          className="isolate z-50 outline-none"
          align={align ?? 'start'}
          alignOffset={alignOffset}
          side={side ?? (vertical ? 'inline-end' : 'bottom')}
          sideOffset={sideOffset}
        >
          <MenuPrimitive.Popup
            data-slot="menubar-content"
            data-variant={resolvedVariant}
            data-theme={resolvedTheme}
            className={cn(menuContentBaseStyles, className)}
            {...props}
          />
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenubarContext.Provider>
  );
}
function MenubarGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot="menubar-group" {...props} />;
}
function MenubarLabel({
  className,
  inset,
  ...props
}: MenuPrimitive.GroupLabel.Props & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="menubar-label"
      data-inset={inset}
      className={cn('px-1.5 py-1 text-xs text-theme-11 data-inset:pl-7', className)}
      {...props}
    />
  );
}
function MenubarItem({
  className,
  inset,
  variant = 'default',
  ...props
}: MenuPrimitive.Item.Props & {
  inset?: boolean;
  variant?: 'default' | 'destructive';
}) {
  const { variant: menuVariant } = React.useContext(MenubarContext);

  return (
    <MenuPrimitive.Item
      data-slot="menubar-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        'group/menubar-item',
        menuItemBaseStyles,
        itemHighlight[menuVariant][variant],
        className
      )}
      {...props}
    />
  );
}
function MenubarCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: MenuPrimitive.CheckboxItem.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(MenubarContext);

  return (
    <MenuPrimitive.CheckboxItem
      data-slot="menubar-checkbox-item"
      data-inset={inset}
      className={cn(menuIndicatorItemBaseStyles, itemHighlight[menuVariant].default, className)}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="menubar-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  );
}
function MenubarRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return <MenuPrimitive.RadioGroup data-slot="menubar-radio-group" {...props} />;
}
function MenubarRadioItem({
  className,
  children,
  inset,
  ...props
}: MenuPrimitive.RadioItem.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(MenubarContext);

  return (
    <MenuPrimitive.RadioItem
      data-slot="menubar-radio-item"
      data-inset={inset}
      className={cn(menuIndicatorItemBaseStyles, itemHighlight[menuVariant].default, className)}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="menubar-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  );
}
function MenubarSub({ ...props }: MenuPrimitive.SubmenuRoot.Props) {
  return <MenuPrimitive.SubmenuRoot data-slot="menubar-sub" {...props} />;
}
function MenubarSubTrigger({
  className,
  inset,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props & {
  inset?: boolean;
}) {
  const { variant: menuVariant } = React.useContext(MenubarContext);

  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="menubar-sub-trigger"
      data-inset={inset}
      className={cn(menuItemBaseStyles, subTriggerHighlight[menuVariant], className)}
      {...props}
    >
      {children}
      <ChevronRightIcon className="cn-rtl-flip ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  );
}
function MenubarSubContent({
  align = 'start',
  alignOffset = -3,
  side = 'inline-end',
  sideOffset = 0,
  className,
  ...props
}: Omit<React.ComponentProps<typeof MenubarContent>, 'variant'>) {
  return (
    <MenubarContent
      data-slot="menubar-sub-content"
      className={cn('w-auto min-w-24', className)}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  );
}
function MenubarSeparator({
  className,
  inset,
  ...props
}: MenuPrimitive.Separator.Props & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.Separator
      data-slot="menubar-separator"
      data-inset={inset}
      className={cn('-mx-1 my-1 h-px bg-neutral-a6 data-inset:mx-0', className)}
      {...props}
    />
  );
}
function MenubarShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="menubar-shortcut"
      className={cn(
        'ml-auto pl-4 text-xs tracking-widest text-theme-11 group-focus/menubar-item:text-inherit',
        className
      )}
      {...props}
    />
  );
}

export {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarGroup,
  MenubarLabel,
  MenubarItem,
  MenubarCheckboxItem,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubTrigger,
  MenubarSubContent,
};
