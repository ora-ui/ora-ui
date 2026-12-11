import { SignalIcon } from '@heroicons/react/16/solid';
import { Badge } from '@/registry/ui/badge';

export default function BadgeHero() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="solid" data-accent="blue">
        New
      </Badge>
      <Badge variant="soft" data-accent="red">
        <SignalIcon />
        Live
      </Badge>
      <Badge variant="outline" data-accent="green">
        POST
      </Badge>
    </div>
  );
}
