import { SignalIcon } from '@heroicons/react/16/solid';
import { Badge } from '@/registry/ui/badge';

export default function BadgeHero() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="solid" data-theme="accent">
        New
      </Badge>
      <Badge variant="soft" data-theme="destructive">
        <SignalIcon />
        Live
      </Badge>
      <Badge variant="outline" data-theme="success">
        POST
      </Badge>
    </div>
  );
}
