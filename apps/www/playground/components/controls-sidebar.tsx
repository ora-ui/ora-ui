'use client';

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  ArrowsHorizontalIcon,
  ArrowsVerticalIcon,
  ArticleIcon,
  CaretDownIcon,
  CaretUpDownIcon,
  FadersIcon,
  MinusIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  SwatchesIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useTheme } from 'next-themes';
import { Collapsible } from '@base-ui/react/collapsible';
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { Select as SelectPrimitive } from '@base-ui/react/select';

import { DEFAULT_RADIUS, RADIUS_STEPS, RADIUS_STORAGE_KEY } from '@/playground/lib/radius';
import { Button } from '@/registry/ui/button';
import type {
  ContentGroup,
  EntrySchema,
  EntryState,
  InputSpec,
  ItemFieldSpec,
  ItemShape,
  ListItem,
  VariantSpec,
} from '@/playground/lib/types';
import { Select, SelectContent, SelectItem, SelectValue } from '@/registry/ui/select';
import { Input } from '@/registry/ui/input';
import { Label } from '@/registry/ui/label';
import { Switch } from '@/registry/ui/switch';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/registry/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/registry/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/registry/ui/tooltip';

export function ControlsSidebar({
  schema,
  state,
  setVariant,
  setBehavior,
  setInput,
}: {
  schema: EntrySchema;
  state: EntryState;
  setVariant: (key: string, value: string | boolean) => void;
  setBehavior: (key: string, value: string | boolean) => void;
  setInput: (key: string, value: unknown) => void;
}) {
  const groups = schema.groups ?? [];
  const groupedKeys = new Set(groups.flatMap((g) => [g.toggleKey, ...g.children]));
  const ungroupedEntries = Object.entries(schema.content ?? {}).filter(
    ([key]) => !groupedKeys.has(key)
  );
  const hasUngrouped = ungroupedEntries.length > 0;
  const hasContent = hasUngrouped || groups.length > 0;
  const hasControls =
    Object.keys(schema.variants).length > 0 || Object.keys(schema.behavior ?? {}).length > 0;

  return (
    <aside className="w-85 shrink-0 m-3 rounded-md border border-neutral-a6/50 overflow-hidden [--sidebar-pad:--spacing(3)]">
      <Tabs defaultValue="controls">
        <TabsList className="w-full gap-2 border-b border-neutral-a6/50 p-1">
          <TabsTab value="controls" className="gap-1.5">
            <FadersIcon />
            Controls
          </TabsTab>
          <TabsTab value="content" className="gap-1.5">
            <ArticleIcon />
            Content
          </TabsTab>
          <TabsTab value="theme" className="gap-1.5">
            <SwatchesIcon />
            Theming
          </TabsTab>
        </TabsList>
        <TabsPanel value="controls">
          {hasControls ? (
            <div className="flex flex-col gap-2 p-(--sidebar-pad)">
              <div className="flex flex-row items-center gap-2">
                <h3 className="text-xs font-medium tracking-wide text-neutral-11">Properties</h3>
                <div className="h-px flex-1 bg-neutral-a6" />
              </div>
              {Object.entries(schema.variants).map(([key, spec]) => (
                <EnumRow
                  key={`v:${key}`}
                  controlKey={key}
                  spec={spec}
                  value={state.variants[key]}
                  onChange={(value) => setVariant(key, value)}
                  allowThemeSwatch
                />
              ))}
              {Object.entries(schema.behavior ?? {}).map(([key, spec]) => (
                <EnumRow
                  key={`b:${key}`}
                  controlKey={key}
                  spec={spec}
                  value={state.behavior[key]}
                  onChange={(value) => setBehavior(key, value)}
                />
              ))}
            </div>
          ) : (
            <EmptyState message="No controls for this component." />
          )}
        </TabsPanel>
        <TabsPanel value="content">
          {hasContent ? (
            <>
              {hasUngrouped && (
                <div className="flex flex-col gap-2 p-(--sidebar-pad)">
                  {ungroupedEntries.map(([key, spec]) => (
                    <InputControl
                      key={key}
                      label={spec.label ?? key}
                      spec={spec}
                      value={state.inputs[key]}
                      disabled={spec.visibleWhen ? !spec.visibleWhen(state.inputs) : false}
                      onChange={(value) => setInput(key, value)}
                    />
                  ))}
                </div>
              )}
              {groups.map((group) => (
                <GroupSection
                  key={group.toggleKey}
                  group={group}
                  content={schema.content ?? {}}
                  state={state}
                  setInput={setInput}
                />
              ))}
            </>
          ) : (
            <EmptyState message="No content for this component." />
          )}
        </TabsPanel>
        <TabsPanel value="theme" keepMounted>
          <ThemingPanel />
        </TabsPanel>
      </Tabs>
    </aside>
  );
}

function ControlRow({
  label,
  asLabel = false,
  endPad = false,
  children,
}: {
  label: string;
  asLabel?: boolean;
  endPad?: boolean;
  children: ReactNode;
}) {
  const className = `flex h-9 items-center justify-between gap-5 rounded-[min(calc(var(--radius)*1.2),14px)] bg-neutral-a2 p-1 pl-2 text-sm ${endPad ? 'pr-2' : ''}`;
  if (asLabel) {
    return (
      <Label className={className}>
        <span className="text-neutral-11">{label}</span>
        {children}
      </Label>
    );
  }
  return (
    <div className={className}>
      <span className="text-neutral-11">{label}</span>
      {children}
    </div>
  );
}

const ORIENTATION_ICONS: Record<string, typeof ArrowsHorizontalIcon> = {
  horizontal: ArrowsHorizontalIcon,
  vertical: ArrowsVerticalIcon,
};

function EnumRow({
  controlKey,
  spec,
  value,
  onChange,
  allowThemeSwatch = false,
}: {
  controlKey: string;
  spec: VariantSpec;
  value: string | boolean;
  onChange: (value: string | boolean) => void;
  allowThemeSwatch?: boolean;
}) {
  const label = spec.label ?? controlKey;
  if ('type' in spec) {
    return (
      <ControlRow label={label} endPad>
        <Switch checked={value === true} onCheckedChange={(next) => onChange(next)} />
      </ControlRow>
    );
  }
  const stringValue = value as string;
  const isThemeSwatch = allowThemeSwatch && controlKey === 'theme';
  const forceSelect = controlKey === 'variant';
  const isTwoState = !isThemeSwatch && !forceSelect && spec.values.length === 2;
  const isBooleanPair =
    isTwoState && [...spec.values].sort().join(',') === ['false', 'true'].join(',');
  if (isBooleanPair) {
    return (
      <ControlRow label={label} endPad>
        <Switch
          checked={stringValue === 'true'}
          onCheckedChange={(next) => onChange(next ? 'true' : 'false')}
        />
      </ControlRow>
    );
  }
  if (isTwoState) {
    const iconFor = controlKey === 'orientation' ? ORIENTATION_ICONS : null;
    return (
      <ControlRow label={label}>
        <ToggleGroup
          size="sm"
          value={[stringValue]}
          onValueChange={(next) => {
            const picked = next.find((v) => v !== stringValue) ?? next[0];
            if (picked) onChange(picked);
          }}
        >
          {spec.values.map((v) => {
            const Icon = iconFor?.[v];
            const labelText = v.charAt(0).toUpperCase() + v.slice(1);
            if (Icon) {
              return (
                <Tooltip key={v}>
                  <TooltipTrigger
                    render={
                      <ToggleGroupItem value={v} aria-label={labelText}>
                        <Icon />
                      </ToggleGroupItem>
                    }
                  />
                  <TooltipContent>{labelText}</TooltipContent>
                </Tooltip>
              );
            }
            return (
              <ToggleGroupItem key={v} value={v}>
                {v}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </ControlRow>
    );
  }
  if (isThemeSwatch) {
    return (
      <ControlRow label={label} endPad>
        <ThemeSwatchInput values={spec.values} value={stringValue} onChange={onChange} />
      </ControlRow>
    );
  }
  return (
    <ControlRow label={label}>
      <Select value={stringValue} onValueChange={(v) => onChange(v as string)}>
        <SelectPrimitive.Trigger
          render={
            <Button variant="ghost" size="sm" className="justify-between">
              <SelectValue />
              <CaretUpDownIcon />
            </Button>
          }
        />
        <SelectContent>
          {spec.values.map((v) => (
            <SelectItem key={v} value={v}>
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </ControlRow>
  );
}

function GroupSection({
  group,
  content,
  state,
  setInput,
}: {
  group: ContentGroup;
  content: Record<string, InputSpec>;
  state: EntryState;
  setInput: (key: string, value: unknown) => void;
}) {
  const open = state.inputs[group.toggleKey] === true;
  const childEntries = group.children
    .map((key) => [key, content[key]] as const)
    .filter(([, spec]) => spec !== undefined);

  return (
    <Collapsible.Root open={open} onOpenChange={(next) => setInput(group.toggleKey, next)}>
      <Collapsible.Trigger
        render={
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 p-(--sidebar-pad) text-sm text-neutral-12 outline-none transition-colors hover:bg-neutral-a2 data-panel-open:bg-neutral-a2 focus-visible:outline-2 focus-visible:outline-neutral-8 focus-visible:-outline-offset-2"
          >
            <span className="text-xs font-medium tracking-wide text-neutral-11">{group.label}</span>
            {open ? (
              <MinusIcon className="size-4 text-neutral-11" />
            ) : (
              <PlusIcon className="size-4 text-neutral-11" />
            )}
          </button>
        }
      />
      <Collapsible.Panel className="overflow-hidden data-ending-style:h-0 data-starting-style:h-0 transition-[height] duration-150 h-(--collapsible-panel-height)">
        <div className="flex flex-col gap-2 p-(--sidebar-pad)">
          {childEntries.map(([key, spec]) => (
            <InputControl
              key={key}
              label={spec.label ?? key}
              spec={spec}
              value={state.inputs[key]}
              disabled={spec.visibleWhen ? !spec.visibleWhen(state.inputs) : false}
              onChange={(value) => setInput(key, value)}
            />
          ))}
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

type InputControlProps = {
  label: string;
  spec: InputSpec;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
};

function InputControl({ label, spec, value, disabled, onChange }: InputControlProps) {
  switch (spec.type) {
    case 'string':
      return (
        <StringInput
          label={label}
          value={value as string}
          disabled={disabled}
          onChange={onChange}
        />
      );
    case 'boolean':
      return (
        <BooleanInput
          label={label}
          value={value as boolean}
          disabled={disabled}
          onChange={onChange}
        />
      );
    case 'select':
      return (
        <SelectInput
          label={label}
          values={spec.values}
          value={value as string}
          disabled={disabled}
          onChange={onChange}
        />
      );
    case 'list':
      return (
        <ListInput
          label={label}
          itemLabel={spec.itemLabel ?? 'Item'}
          itemShape={spec.itemShape}
          value={(value as ListItem[]) ?? []}
          onChange={(next) => onChange(next)}
        />
      );
  }
}

function ListInput({
  label,
  itemLabel,
  itemShape,
  value,
  onChange,
}: {
  label: string;
  itemLabel: string;
  itemShape: ItemShape;
  value: ListItem[];
  onChange: (next: ListItem[]) => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const fieldKeys = Object.keys(itemShape);
  const summaryKey = fieldKeys[0];

  const updateItem = (index: number, key: string, fieldValue: string) => {
    const next = value.map((item, i) => (i === index ? { ...item, [key]: fieldValue } : item));
    onChange(next);
  };
  const removeItem = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
    setOpenIndex((current) => {
      if (current === null) return null;
      if (current === index) return null;
      if (current > index) return current - 1;
      return current;
    });
  };
  const addItem = () => {
    const fresh: ListItem = {};
    for (const [key, spec] of Object.entries(itemShape)) {
      fresh[key] = spec.default;
    }
    onChange([...value, fresh]);
    setOpenIndex(value.length);
  };

  return (
    <div className="flex flex-col gap-2 text-sm">
      <span className="text-sm text-neutral-11">{label}</span>
      <div className="flex flex-col gap-1">
        {value.map((item, index) => {
          const open = openIndex === index;
          const summary = summaryKey ? item[summaryKey] : '';
          const fallback = `${itemLabel} ${index + 1}`;
          return (
            <Collapsible.Root
              key={index}
              open={open}
              onOpenChange={(next) => setOpenIndex(next ? index : null)}
              className="rounded-dynamic border border-neutral-a6 bg-background"
            >
              <div className="flex items-center">
                <Collapsible.Trigger
                  render={
                    <button
                      type="button"
                      className="flex flex-1 items-center gap-2 rounded-dynamic px-2 py-1.5 text-left text-sm text-neutral-12 outline-none transition-colors hover:bg-neutral-a2 focus-visible:outline-2 focus-visible:outline-neutral-8 focus-visible:-outline-offset-2"
                    >
                      <CaretDownIcon
                        className="size-3 shrink-0 text-neutral-11 transition-transform duration-150 group-aria-expanded:rotate-180"
                        data-rotate={open ? 'true' : undefined}
                        style={{ transform: open ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                      />
                      <span className="flex-1 truncate">{summary || fallback}</span>
                    </button>
                  }
                />
                <button
                  type="button"
                  aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
                  onClick={() => removeItem(index)}
                  className="mr-1 rounded-dynamic p-1 text-neutral-11 outline-none transition-colors hover:bg-neutral-a2 hover:text-neutral-12 focus-visible:outline-2 focus-visible:outline-neutral-8"
                >
                  <TrashIcon className="size-3.5" />
                </button>
              </div>
              <Collapsible.Panel className="overflow-hidden transition-[height] duration-150 data-ending-style:h-0 data-starting-style:h-0 h-(--collapsible-panel-height)">
                <div className="flex flex-col gap-2 border-t border-neutral-a6 p-2">
                  {Object.entries(itemShape).map(([fieldKey, fieldSpec]) => (
                    <ItemFieldInput
                      key={fieldKey}
                      spec={fieldSpec}
                      value={item[fieldKey] ?? fieldSpec.default}
                      onChange={(next) => updateItem(index, fieldKey, next)}
                    />
                  ))}
                </div>
              </Collapsible.Panel>
            </Collapsible.Root>
          );
        })}
      </div>
      <Button variant="outline" size="sm" onClick={addItem} className="w-max">
        <PlusIcon /> Add {itemLabel.toLowerCase()}
      </Button>
    </div>
  );
}

function ItemFieldInput({
  spec,
  value,
  onChange,
}: {
  spec: ItemFieldSpec;
  value: string;
  onChange: (next: string) => void;
}) {
  const label = spec.label ?? '';
  if (spec.type === 'select') {
    return (
      <SelectInput
        label={label}
        values={spec.values}
        value={value}
        disabled={false}
        onChange={(next) => onChange(next)}
      />
    );
  }
  return (
    <Label className="flex flex-col gap-1 text-sm">
      <span className="text-sm text-neutral-11">{label}</span>
      <Input
        type="text"
        variant="surface"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Label>
  );
}

function StringInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <ControlRow label={label} asLabel>
      <Input
        type="text"
        variant="surface"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-35"
      />
    </ControlRow>
  );
}

function BooleanInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <ControlRow label={label} endPad>
      <Switch checked={value} disabled={disabled} onCheckedChange={onChange} />
    </ControlRow>
  );
}

function ThemeSwatchInput({
  values,
  value,
  onChange,
}: {
  values: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroupPrimitive
      value={value}
      onValueChange={(next) => onChange(next as string)}
      className="flex flex-wrap justify-end gap-2"
    >
      {values.map((v) => (
        <RadioPrimitive.Root
          key={v}
          value={v}
          aria-label={v}
          data-theme={v}
          className="group/swatch flex size-5 shrink-0 items-center justify-center rounded-(--swatch-radius) outline-2 outline-offset-2 outline-transparent ring-1 ring-inset ring-neutral-a7/50 data-checked:ring-0 data-checked:outline-neutral-8 focus-visible:outline-neutral-8 [--swatch-radius:min(var(--radius),max(8px,calc(var(--radius)-100px)))]"
        >
          <Tooltip>
            <TooltipTrigger
              render={
                <span
                  className="size-full rounded-(--swatch-radius)"
                  style={{ backgroundColor: 'var(--theme-9)' }}
                />
              }
            />
            <TooltipContent>{v.charAt(0).toUpperCase() + v.slice(1)}</TooltipContent>
          </Tooltip>
        </RadioPrimitive.Root>
      ))}
    </RadioGroupPrimitive>
  );
}

function SelectInput({
  label,
  values,
  value,
  disabled,
  onChange,
}: {
  label: string;
  values: readonly string[];
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  if (values.length === 2) {
    return (
      <ControlRow label={label}>
        <ToggleGroup
          size="sm"
          disabled={disabled}
          value={[value]}
          onValueChange={(next) => {
            const picked = next.find((v) => v !== value) ?? next[0];
            if (picked) onChange(picked);
          }}
        >
          {values.map((v) => (
            <ToggleGroupItem key={v} value={v}>
              {v}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </ControlRow>
    );
  }
  return (
    <ControlRow label={label}>
      <Select value={value} onValueChange={(v) => onChange(v as string)} disabled={disabled}>
        <SelectPrimitive.Trigger
          render={
            <Button variant="ghost" size="sm" className="justify-between">
              <SelectValue />
              <CaretUpDownIcon className="size-4 text-neutral-11" />
            </Button>
          }
        />
        <SelectContent variant="solid">
          {values.map((v) => (
            <SelectItem key={v} value={v}>
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </ControlRow>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center p-(--sidebar-pad) py-8 text-center text-xs text-neutral-11">
      {message}
    </div>
  );
}

function SectionHeader({ label }: { label: string }) {
  return <h3 className="text-xs tracking-wide text-neutral-11">{label}</h3>;
}

function ColorSwatch({ name, colour }: { name: string; colour: string }) {
  return (
    <RadioPrimitive.Root
      value={name}
      aria-label={name}
      className="group/swatch flex size-5 shrink-0 items-center justify-center rounded-(--swatch-radius) outline-2 outline-offset-2 outline-transparent ring-1 ring-inset ring-neutral-a7/50 data-checked:ring-0 data-checked:outline-neutral-8 focus-visible:outline-neutral-8 [--swatch-radius:min(var(--radius),max(8px,calc(var(--radius)-100px)))]"
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              className="size-full rounded-(--swatch-radius)"
              style={{ backgroundColor: colour }}
            />
          }
        />
        <TooltipContent>{name.charAt(0).toUpperCase() + name.slice(1)}</TooltipContent>
      </Tooltip>
    </RadioPrimitive.Root>
  );
}

const radiusListeners = new Set<() => void>();

function subscribeRadius(onChange: () => void) {
  radiusListeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === RADIUS_STORAGE_KEY || e.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    radiusListeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

function getRadius() {
  try {
    const stored = localStorage.getItem(RADIUS_STORAGE_KEY);
    return RADIUS_STEPS.find((s) => s.value === stored)?.value ?? DEFAULT_RADIUS;
  } catch {
    return DEFAULT_RADIUS;
  }
}

function getServerRadius() {
  return DEFAULT_RADIUS;
}

function writeRadius(next: string) {
  try {
    localStorage.setItem(RADIUS_STORAGE_KEY, next);
  } catch {}
  radiusListeners.forEach((listener) => listener());
}

function subscribeNever() {
  return () => {};
}

function getHydrated() {
  return true;
}

function getNotHydrated() {
  return false;
}

function ThemingPanel() {
  const { resolvedTheme, setTheme } = useTheme();
  const [gray, setGray] = useState('gray');
  const [accent, setAccent] = useState('blue');
  const radius = useSyncExternalStore(subscribeRadius, getRadius, getServerRadius);
  const mounted = useSyncExternalStore(subscribeNever, getHydrated, getNotHydrated);
  const mode = mounted && resolvedTheme === 'dark' ? 'dark' : 'light';
  /*
   * Base UI's radio group keeps its tab stop on the value it mounted with, so the
   * groups whose value is only known after mount remount once to move it.
   */
  const mountKey = mounted ? 'mounted' : 'ssr';

  useEffect(() => {
    if (!mounted) return;
    const step = RADIUS_STEPS.find((s) => s.value === radius);
    if (step) document.documentElement.style.setProperty('--radius', step.radius);
  }, [radius, mounted]);

  return (
    <div className="flex flex-col p-(--sidebar-pad) gap-6 font-normal">
      <section className="flex flex-col gap-2">
        <SectionHeader label="Accent color" />
        <RadioGroupPrimitive
          value={accent}
          onValueChange={(next) => setAccent(next as string)}
          className="flex flex-wrap gap-1"
        >
          <ColorSwatch name="blue" colour="var(--accent-9)" />
        </RadioGroupPrimitive>
      </section>

      <section className="flex flex-col gap-2">
        <SectionHeader label="Gray color" />
        <RadioGroupPrimitive
          value={gray}
          onValueChange={(next) => setGray(next as string)}
          className="flex flex-wrap gap-1"
        >
          <ColorSwatch name="gray" colour="var(--neutral-9)" />
        </RadioGroupPrimitive>
      </section>

      <section className="flex flex-col gap-2">
        <SectionHeader label="Appearance" />
        <RadioGroupPrimitive
          key={mountKey}
          value={mode}
          onValueChange={(next) => setTheme(next as string)}
          className="grid grid-cols-[1fr_1fr] gap-1"
        >
          {(
            [
              { value: 'light', label: 'Light', Icon: SunIcon },
              { value: 'dark', label: 'Dark', Icon: MoonIcon },
            ] as const
          ).map(({ value, label, Icon }) => (
            <RadioPrimitive.Root
              key={value}
              value={value}
              aria-label={label}
              className="group/appearance flex h-8 cursor-default items-center justify-center gap-1 rounded-sm text-sm text-neutral-11 ring-1 ring-inset ring-neutral-a7/50 data-checked:ring-0 data-checked:outline-2 data-checked:outline-neutral-12 data-checked:text-neutral-12"
            >
              <Icon className="size-4" />
              {label}
            </RadioPrimitive.Root>
          ))}
        </RadioGroupPrimitive>
      </section>

      <section className="flex flex-col gap-2">
        <SectionHeader label="Radius" />
        <RadioGroupPrimitive
          key={mountKey}
          value={radius}
          onValueChange={(next) => writeRadius(next as string)}
          className="flex justify-between"
        >
          {RADIUS_STEPS.map(({ value, label, radius: r }) => (
            <RadioPrimitive.Root
              key={value}
              value={value}
              aria-label={label}
              className="group/radius flex cursor-default flex-col items-center gap-1 outline-none"
            >
              <span className="flex size-10 items-center justify-center rounded-sm p-2 ring-1 ring-inset ring-neutral-a7/50 group-data-checked/radius:ring-0 group-data-checked/radius:outline-2 group-data-checked/radius:outline-neutral-12">
                <span
                  className="size-full border-l-2 border-t-2 border-neutral-8 bg-neutral-a3"
                  style={{ borderTopLeftRadius: r }}
                />
              </span>
              <span className="text-[11px] capitalize text-neutral-12">{label}</span>
            </RadioPrimitive.Root>
          ))}
        </RadioGroupPrimitive>
      </section>
    </div>
  );
}
