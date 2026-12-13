import { Checkbox } from '@/registry/ui/checkbox';

export function CheckboxNeutral() {
  return (
    <label className="flex items-center gap-2">
      <Checkbox defaultChecked />
      <span className="text-sm text-foreground">Accept terms and conditions</span>
    </label>
  );
}

export function CheckboxAccent() {
  return (
    <label className="flex items-center gap-2">
      <Checkbox data-theme="accent" defaultChecked />
      <span className="text-sm text-foreground">Accept terms and conditions</span>
    </label>
  );
}

export default CheckboxNeutral;
