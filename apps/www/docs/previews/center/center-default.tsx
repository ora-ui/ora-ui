import { Center } from '@/registry/ui/center';

export default function CenterDefault() {
  return (
    <Center
      render={<section aria-label="Empty state" />}
      className="size-40 rounded-md border border-neutral-a6"
    >
      <p className="rounded-sm bg-neutral-a3 px-4 py-3 text-sm">Nothing here yet</p>
    </Center>
  );
}
