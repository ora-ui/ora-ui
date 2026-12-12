import { Button } from '@/registry/ui/button';

export function ButtonGray() {
  return <Button>Cancel</Button>;
}

export function ButtonAccent() {
  return <Button data-theme="accent">Cancel</Button>;
}

export function ButtonDestructive() {
  return <Button data-theme="destructive">Cancel</Button>;
}

export default ButtonGray;
