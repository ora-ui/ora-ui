/* The e2e run sets NEXT_PUBLIC_ORA_E2E on a production build, so it serves the dev-only pages too. */
export const DEV_PAGES_ENABLED =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ORA_E2E === '1';
