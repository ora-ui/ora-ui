import { Badge } from '@/registry/ui/badge';

export function BadgeGray() {
  return <Badge>Badge</Badge>;
}

export function BadgeAccent() {
  return <Badge data-theme="accent">Badge</Badge>;
}

export function BadgeDestructive() {
  return <Badge data-theme="destructive">Badge</Badge>;
}

export function BadgeWarning() {
  return <Badge data-theme="warning">Badge</Badge>;
}

export function BadgeSuccess() {
  return <Badge data-theme="success">Badge</Badge>;
}

export default BadgeGray;
