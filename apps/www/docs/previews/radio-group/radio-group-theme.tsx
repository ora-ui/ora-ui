'use client';

import { RadioGroup, RadioGroupItem } from '@/registry/ui/radio-group';

function Options({ theme }: { theme?: string }) {
  return (
    <RadioGroup defaultValue="a" className="w-48" data-theme={theme}>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-12">
        <RadioGroupItem value="a" />
        Option A
      </label>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-12">
        <RadioGroupItem value="b" />
        Option B
      </label>
    </RadioGroup>
  );
}

export function RadioGroupNeutral() {
  return <Options />;
}

export function RadioGroupAccent() {
  return <Options theme="accent" />;
}

export default RadioGroupNeutral;
