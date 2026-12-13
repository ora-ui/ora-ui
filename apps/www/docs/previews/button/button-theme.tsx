import { Button } from '@/registry/ui/button';

export function ButtonNeutral() {
  return <Button>Neutral</Button>;
}

export function ButtonAccent() {
  return <Button data-theme="accent">Accent</Button>;
}

export function ButtonDestructive() {
  return <Button data-theme="destructive">Destructive</Button>;
}

export default ButtonNeutral;
