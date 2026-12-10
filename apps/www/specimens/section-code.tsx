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
      className="overflow-hidden rounded-xl border border-border bg-ui"
    >
      <div className="flex h-9 items-center justify-between pr-1 pl-3">
        <Collapsible.Trigger className="group flex h-7 items-center gap-2 rounded-md text-[13px] leading-5 text-secondary transition-colors duration-150 ease-out hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <CaretRightIcon className="size-3 transition-transform duration-150 ease-out group-data-[panel-open]:rotate-90 motion-reduce:transition-none" />
          {open ? 'Hide code' : 'Show code'}
        </Collapsible.Trigger>
        <CodeBlockCopyButton code={source} floating className="static" />
      </div>
      <Collapsible.Panel className="border-t border-border">
        <CodeBlock className="max-h-96 overscroll-contain">{highlighted}</CodeBlock>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
