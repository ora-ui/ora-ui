import { highlight } from 'fumadocs-core/highlight';
import sources from '@/registry/lib/sources.generated';
import { CodeBlock } from '@/docs/components/code-block';
import { CodeCollapsibleWrapper } from '@/docs/components/code-collapsible-wrapper';
import { CodeBlockCommandBar, CodeBlockCopyButton } from '@/docs/components/code-block-command-bar';

interface ComponentSourceProps {
  name: string;
}

export async function ComponentSource({ name }: ComponentSourceProps) {
  const src = sources[name];

  if (!src) {
    return <p className="text-sm text-neutral-11">Source not found: {name}</p>;
  }

  const lineCount = src.split('\n').length;

  const highlighted = await highlight(src, {
    lang: 'tsx',
    themes: { light: 'github-light-default', dark: 'github-dark' },
  });

  return (
    <div className="overflow-hidden rounded-(--radius-panel) border border-neutral-a6 bg-neutral-a2">
      <CodeCollapsibleWrapper
        lineCount={lineCount}
        commandBar={
          <CodeBlockCommandBar className="justify-between">
            <span className="px-1 text-sm text-neutral-11">{`components/ui/${name}.tsx`}</span>
            <CodeBlockCopyButton code={src} />
          </CodeBlockCommandBar>
        }
      >
        <CodeBlock>{highlighted}</CodeBlock>
      </CodeCollapsibleWrapper>
    </div>
  );
}
