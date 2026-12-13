'use client';

import { Link } from '@/registry/ui/link';
import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from '@/registry/ui/preview-card';

type Side = 'top' | 'right' | 'bottom' | 'left';

function PreviewCardOnSide({ side, children }: { side: Side; children: string }) {
  return (
    <PreviewCard>
      <PreviewCardTrigger render={<Link href="https://ora-ui.com" underline="always" />}>
        {children}
      </PreviewCardTrigger>
      <PreviewCardContent side={side} className="flex flex-col gap-1">
        <p className="font-medium">Ora UI</p>
        <p className="text-neutral-11">
          Styled primitives and composable patterns for building accessible interfaces.
        </p>
      </PreviewCardContent>
    </PreviewCard>
  );
}

export function PreviewCardTop() {
  return <PreviewCardOnSide side="top">Top</PreviewCardOnSide>;
}

export function PreviewCardRight() {
  return <PreviewCardOnSide side="right">Right</PreviewCardOnSide>;
}

export function PreviewCardBottom() {
  return <PreviewCardOnSide side="bottom">Bottom</PreviewCardOnSide>;
}

export function PreviewCardLeft() {
  return <PreviewCardOnSide side="left">Left</PreviewCardOnSide>;
}

export default PreviewCardBottom;
