import { PLAYGROUND_ENABLED } from '@/playground/lib/enabled';

const links = [
  { href: '/components', label: 'Components', enabled: true },
  { href: '/playground', label: 'Playground', enabled: PLAYGROUND_ENABLED },
];

export const primaryLinks = links.filter((link) => link.enabled);
