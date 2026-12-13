import { cn } from '@/registry/lib/utils';

/*
 * A full-height layout line, fixed to the viewport so it needs no page height.
 * Its marker sits where it crosses the sticky header's bottom border.
 */
export function Rail({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      data-slot="rail"
      className={cn(
        'pointer-events-none fixed inset-y-0 z-50 hidden w-px bg-(--rail-color) lg:block',
        className
      )}
    >
      <div
        data-slot="rail-marker"
        className="absolute top-[calc(var(--header-height)-0.5px)] left-1/2 size-2 -translate-1/2 rounded-(--rail-marker-radius) border border-(--rail-color) bg-neutral-3 shadow-xs"
      />
    </div>
  );
}
