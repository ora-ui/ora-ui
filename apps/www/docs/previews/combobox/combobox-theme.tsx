'use client';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/registry/ui/combobox';

const fruits = [
  'Apple',
  'Banana',
  'Cherry',
  'Grape',
  'Kiwi',
  'Mango',
  'Orange',
  'Peach',
  'Pear',
  'Strawberry',
];

function FruitCombobox({ theme }: { theme?: string }) {
  return (
    <Combobox items={fruits} defaultValue="Apple">
      <ComboboxInputGroup className="w-64">
        <ComboboxInput aria-label="Fruit" placeholder="Select a fruit" />
        <ComboboxTrigger />
      </ComboboxInputGroup>
      <ComboboxContent data-theme={theme}>
        <ComboboxEmpty>No fruits found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

export function ComboboxNeutral() {
  return <FruitCombobox />;
}

export function ComboboxAccent() {
  return <FruitCombobox theme="accent" />;
}

export default ComboboxNeutral;
