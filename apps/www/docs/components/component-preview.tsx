import { registry } from '@/docs/previews/registry.generated';
import { ExampleCard } from '@/docs/components/example-card';
import { toSection, type SelectOption } from '@/docs/lib/examples';

interface ComponentPreviewProps {
  name: string;
  select?: SelectOption[];
}

export async function ComponentPreview({ name, select }: ComponentPreviewProps) {
  const entry = registry[name];
  if (!entry) return <p className="text-sm text-neutral-11">Preview not found: {name}</p>;

  return <ExampleCard section={toSection(entry, select)} />;
}
