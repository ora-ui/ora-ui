import { Flex } from '@/registry/ui/flex';

export default function FlexDefault() {
  return (
    <Flex render={<ul role="list" />} className="flex-col gap-2">
      <li className="rounded-sm bg-neutral-a3 px-4 py-3 text-sm">One</li>
      <li className="rounded-sm bg-neutral-a3 px-4 py-3 text-sm">Two</li>
      <li className="rounded-sm bg-neutral-a3 px-4 py-3 text-sm">Three</li>
    </Flex>
  );
}
