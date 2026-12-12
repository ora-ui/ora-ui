import { Center } from '@/registry/ui/center';

export default function CenterDefault() {
  return (
    <Center
      render={<section aria-label="Empty state" />}
      className="size-40 rounded-md border border-gray-a6"
    >
      <p className="rounded-sm bg-gray-a3 px-4 py-3 text-sm">Nothing here yet</p>
    </Center>
  );
}
