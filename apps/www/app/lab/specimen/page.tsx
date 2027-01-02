'use client';

import { CommandIcon } from '@phosphor-icons/react';

import { Button } from '@/registry/ui/button';
import { Checkbox } from '@/registry/ui/checkbox';
import { CheckboxGroup } from '@/registry/ui/checkbox-group';
import { Field, FieldLabel } from '@/registry/ui/form';
import { Input } from '@/registry/ui/input';
import { Kbd, KbdGroup } from '@/registry/ui/kbd';
import { Switch } from '@/registry/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/registry/ui/toggle-group';

// The same mark as the site header's GitHub link.
function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** Real Ora components at real size, measured by scripts/capture-specimen to build the Blender scene. */
export default function Specimen() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-start gap-8 bg-background [&>*]:shrink-0 p-16">
      <Switch data-specimen="switch-off" aria-label="Off" />
      <Switch data-specimen="switch-on" aria-label="On" defaultChecked />
      <Button data-specimen="button-solid">Get started</Button>
      <Button data-specimen="button-outline" variant="outline">
        Browse components
      </Button>
      <Button data-specimen="button-soft" variant="soft">
        Docs
      </Button>
      <Button data-specimen="button-surface" variant="surface">
        <GitHubIcon />
        View on GitHub
      </Button>
      <Input
        data-specimen="input-search"
        aria-label="Search"
        placeholder="Search components"
        className="w-60"
      />
      <Input
        data-specimen="input-empty"
        aria-label="Email"
        placeholder="you@example.com"
        className="w-60"
      />
      <Input
        data-specimen="input-filled"
        aria-label="Name"
        defaultValue="Ora UI"
        className="w-60"
      />
      <div data-specimen="switch-dark" className="inline-flex">
        <Field name="dark" className="flex flex-row items-center gap-3">
          <Switch defaultChecked />
          <FieldLabel>Dark mode</FieldLabel>
        </Field>
      </div>
      <div data-specimen="kbd" className="inline-flex">
        <KbdGroup>
          <Kbd>
            <CommandIcon />
          </Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </div>
      <div data-specimen="checkbox-group" className="inline-flex">
        <CheckboxGroup defaultValue={['accessible', 'composable']}>
          {['Accessible', 'Composable', 'Themeable'].map((label) => (
            <label key={label} className="flex items-center gap-2">
              <Checkbox value={label.toLowerCase()} />
              <span className="text-sm text-foreground">{label}</span>
            </label>
          ))}
        </CheckboxGroup>
      </div>
      <div data-specimen="toggle-group" className="inline-flex">
        <ToggleGroup variant="soft" defaultValue={['week']}>
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
          <ToggleGroupItem value="month">Month</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div data-specimen="swatch-accent" className="size-10 rounded-md bg-accent-9" />
      <div data-specimen="swatch-accent-soft" className="size-10 rounded-md bg-accent-3" />
      <div data-specimen="swatch-theme-10" className="size-10 rounded-md bg-theme-10" />
      <div data-specimen="swatch-accent-5" className="size-10 rounded-md bg-accent-5" />
      <div data-specimen="swatch-accent-4" className="size-10 rounded-md bg-accent-4" />
      <div data-specimen="swatch-accent-7" className="size-10 rounded-md bg-accent-7" />
      <div data-specimen="swatch-theme-a2" className="size-10 rounded-md bg-theme-a2" />
      <div data-specimen="swatch-theme-a3" className="size-10 rounded-md bg-theme-a3" />
      <div data-specimen="swatch-theme-a4" className="size-10 rounded-md bg-theme-a4" />
      <div data-specimen="swatch-theme-a5" className="size-10 rounded-md bg-theme-a5" />
      <div data-specimen="swatch-theme-a8" className="size-10 rounded-md bg-theme-a8" />
    </div>
  );
}
