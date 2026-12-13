import { Badge } from '@/registry/ui/badge';

export function BadgeNeutral() {
  return <Badge>Neutral</Badge>;
}

export function BadgeAccent() {
  return <Badge data-theme="accent">Accent</Badge>;
}

export function BadgeDestructive() {
  return <Badge data-theme="destructive">Destructive</Badge>;
}

export function BadgeWarning() {
  return <Badge data-theme="warning">Warning</Badge>;
}

export function BadgeSuccess() {
  return <Badge data-theme="success">Success</Badge>;
}

export default BadgeNeutral;
