import { PlusCircleIcon } from '@heroicons/react/16/solid';
import { Button } from '@/registry/ui/button';

export function ButtonLeading() {
  return (
    <Button>
      <PlusCircleIcon />
      Leading
    </Button>
  );
}

export function ButtonTrailing() {
  return (
    <Button>
      Trailing
      <PlusCircleIcon />
    </Button>
  );
}

export default ButtonLeading;
