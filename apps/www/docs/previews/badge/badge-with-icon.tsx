import { StarIcon } from '@heroicons/react/16/solid';
import { Badge } from '@/registry/ui/badge';

export function BadgeLeading() {
  return (
    <Badge>
      <StarIcon />
      Leading
    </Badge>
  );
}

export function BadgeTrailing() {
  return (
    <Badge>
      Trailing
      <StarIcon />
    </Badge>
  );
}

export default BadgeLeading;
