'use client';

import * as React from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { CodeBlock } from '@/docs/components/code-block';
import { CodeBlockCopyButton } from '@/docs/components/code-block-command-bar';
import { Button } from '@/registry/ui/button';

export function SectionCode({
  highlighted,
  source,
}: {
  highlighted: React.ReactNode;
  source: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Collapsible.Root open={open} onOpenChange={setOpen}>
      <div className="flex h-10 items-center justify-between border-t border-border px-2">
        <Collapsible.Trigger render={<Button variant="ghost" size="sm" />}>
          {open ? 'Hide code' : 'Show code'}
        </Collapsible.Trigger>
        {open && <CodeBlockCopyButton code={source} />}
      </div>
      <Collapsible.Panel className="border-t border-border">
        <CodeBlock className="max-h-96 overscroll-contain">{highlighted}</CodeBlock>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
