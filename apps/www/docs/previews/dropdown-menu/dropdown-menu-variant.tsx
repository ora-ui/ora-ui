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

function EditMenu({ variant, children }: { variant: 'soft' | 'solid'; children: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline">{children}</Button>} />
      <DropdownMenuContent align="start" variant={variant}>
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

export function DropdownMenuSoft() {
  return <EditMenu variant="soft">Soft</EditMenu>;
}

export function DropdownMenuSolid() {
  return <EditMenu variant="solid">Solid</EditMenu>;
}

export default DropdownMenuSoft;
