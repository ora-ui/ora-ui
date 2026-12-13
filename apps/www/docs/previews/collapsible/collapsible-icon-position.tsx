import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/registry/ui/collapsible';

export function CollapsibleEnd() {
  return (
    <Collapsible className="w-full max-w-sm">
      <CollapsibleTrigger iconPosition="end">End</CollapsibleTrigger>
      <CollapsibleContent>
        Your plan renews on the first of each month. You can cancel at any time.
      </CollapsibleContent>
    </Collapsible>
  );
}

export function CollapsibleStart() {
  return (
    <Collapsible className="w-full max-w-sm">
      <CollapsibleTrigger iconPosition="start">Start</CollapsibleTrigger>
      <CollapsibleContent>
        Your plan renews on the first of each month. You can cancel at any time.
      </CollapsibleContent>
    </Collapsible>
  );
}

export default CollapsibleEnd;
