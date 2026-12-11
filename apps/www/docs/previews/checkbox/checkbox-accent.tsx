import { Checkbox } from '@/registry/ui/checkbox';

export function CheckboxGray() {
  return (
    <label className="flex items-center gap-2">
      <Checkbox defaultChecked />
      <span className="text-sm text-foreground">Accept terms and conditions</span>
    </label>
  );
}

export function CheckboxBlue() {
  return (
    <label className="flex items-center gap-2">
      <Checkbox data-accent="blue" defaultChecked />
      <span className="text-sm text-foreground">Accept terms and conditions</span>
    </label>
  );
}

export default CheckboxGray;
