import { Grid } from '@/registry/ui/grid';

export default function GridDefault() {
  return (
    <Grid render={<ul role="list" />} className="w-72 grid-cols-2 gap-3">
      {['One', 'Two', 'Three', 'Four'].map((label) => (
        <li key={label} className="rounded-sm bg-neutral-a3 px-4 py-3 text-sm">
          {label}
        </li>
      ))}
    </Grid>
  );
}
