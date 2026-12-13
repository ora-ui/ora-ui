import { Switch } from '@/registry/ui/switch';

export function SwitchNeutral() {
  return <Switch defaultChecked />;
}

export function SwitchAccent() {
  return <Switch data-theme="accent" defaultChecked />;
}

export default SwitchNeutral;
