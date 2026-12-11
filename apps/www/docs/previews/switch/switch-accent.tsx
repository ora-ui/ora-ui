import { Switch } from '@/registry/ui/switch';

export function SwitchGray() {
  return <Switch defaultChecked />;
}

export function SwitchBlue() {
  return <Switch data-accent="blue" defaultChecked />;
}

export default SwitchGray;
