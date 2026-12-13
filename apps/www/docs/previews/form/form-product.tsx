'use client';

import { Button } from '@/registry/ui/button';
import { Checkbox } from '@/registry/ui/checkbox';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
} from '@/registry/ui/form';
import { Input } from '@/registry/ui/input';
import { RadioGroup, RadioGroupItem } from '@/registry/ui/radio-group';

const NOTIFICATION_OPTIONS = [
  { value: 'comments', label: 'New comments' },
  { value: 'mentions', label: 'Mentions & replies' },
  { value: 'updates', label: 'Product updates' },
];

const FREQUENCY_OPTIONS = [
  { value: 'realtime', label: 'Real-time' },
  { value: 'daily', label: 'Daily digest' },
  { value: 'weekly', label: 'Weekly summary' },
];

export default function FormProduct() {
  return (
    <Form className="flex w-96 flex-col gap-8">
      <Fieldset>
        <FieldsetLegend>Profile</FieldsetLegend>
        <Field name="name">
          <FieldLabel>Display name</FieldLabel>
          <Input placeholder="Jane Smith" />
          <FieldError />
        </Field>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" placeholder="jane@company.com" />
          <FieldDescription>Used for notifications and sign-in.</FieldDescription>
          <FieldError />
        </Field>
      </Fieldset>
      <Fieldset>
        <FieldsetLegend>Notifications</FieldsetLegend>
        {NOTIFICATION_OPTIONS.map(({ value, label }) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2 text-sm text-neutral-12"
          >
            <Checkbox name={value} />
            {label}
          </label>
        ))}
      </Fieldset>
      <Fieldset>
        <FieldsetLegend>Delivery frequency</FieldsetLegend>
        <RadioGroup defaultValue="daily" className="gap-2">
          {FREQUENCY_OPTIONS.map(({ value, label }) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-2 text-sm text-neutral-12"
            >
              <RadioGroupItem value={value} />
              {label}
            </label>
          ))}
        </RadioGroup>
      </Fieldset>
      <Button type="submit">Save changes</Button>
    </Form>
  );
}
