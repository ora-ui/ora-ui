'use client';

import { Button } from '@/registry/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/registry/ui/dropdown-menu';

function EditMenu({ theme, children }: { theme?: string; children: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline">{children}</Button>} />
      <DropdownMenuContent align="start" data-theme={theme}>
        <DropdownMenuGroup>
          <DropdownMenuItem>Cut</DropdownMenuItem>
          <DropdownMenuItem>Copy</DropdownMenuItem>
          <DropdownMenuItem>Paste</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>Find</DropdownMenuItem>
          <DropdownMenuItem>Select all</DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DropdownMenuNeutral() {
  return <EditMenu>Neutral</EditMenu>;
}

export function DropdownMenuAccent() {
  return <EditMenu theme="accent">Accent</EditMenu>;
}

export default DropdownMenuNeutral;
