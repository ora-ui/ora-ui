'use client';

import * as React from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { CaretRightIcon } from '@phosphor-icons/react';
import { CodeBlock } from '@/docs/components/code-block';
import { CodeBlockCopyButton } from '@/docs/components/code-block-command-bar';

export function SectionCode({
  highlighted,
  source,
}: {
  highlighted: React.ReactNode;
  source: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      className="border-t border-gray-a7 bg-gray-a2"
    >
      <div className="flex h-10 items-center justify-between pr-1.5 pl-4">
        <Collapsible.Trigger className="group flex h-7 items-center gap-2 rounded-md text-[13px] leading-5 text-gray-11 transition-colors duration-150 ease-out hover:text-gray-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-8">
          <CaretRightIcon className="size-3 transition-transform duration-150 ease-out group-data-[panel-open]:rotate-90 motion-reduce:transition-none" />
          {open ? 'Hide code' : 'Show code'}
        </Collapsible.Trigger>
        <CodeBlockCopyButton code={source} floating className="static" />
      </div>
      <Collapsible.Panel className="border-t border-gray-a7 bg-gray-a2">
        <CodeBlock className="max-h-96 overscroll-contain bg-transparent">{highlighted}</CodeBlock>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
