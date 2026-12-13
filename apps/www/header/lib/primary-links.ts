import { DEV_PAGES_ENABLED } from '@/lib/dev-pages';

const links = [
  { href: '/components', label: 'Components', enabled: true },
  { href: '/playground', label: 'Playground', enabled: DEV_PAGES_ENABLED },
];

export const primaryLinks = links.filter((link) => link.enabled);
