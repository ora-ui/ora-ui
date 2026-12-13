'use client';

import { Button } from '@/registry/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/registry/ui/popover';

type Side = 'top' | 'right' | 'bottom' | 'left';

function PopoverOnSide({ side, children }: { side: Side; children: string }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline">{children}</Button>} />
      <PopoverContent side={side}>
        <PopoverHeader>
          <PopoverTitle>Notifications</PopoverTitle>
          <PopoverDescription>You are all caught up.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  );
}

export function PopoverTop() {
  return <PopoverOnSide side="top">Top</PopoverOnSide>;
}

export function PopoverRight() {
  return <PopoverOnSide side="right">Right</PopoverOnSide>;
}

export function PopoverBottom() {
  return <PopoverOnSide side="bottom">Bottom</PopoverOnSide>;
}

export function PopoverLeft() {
  return <PopoverOnSide side="left">Left</PopoverOnSide>;
}

export default PopoverBottom;
