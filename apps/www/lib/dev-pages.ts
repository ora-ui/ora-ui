/* Dev-only pages show outside production builds, on Vercel previews (so they can be checked on a
 * phone), and in the e2e run, which sets NEXT_PUBLIC_ORA_E2E on a production build. */
export const DEV_PAGES_ENABLED =
  process.env.NODE_ENV !== 'production' ||
  process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview' ||
  process.env.NEXT_PUBLIC_ORA_E2E === '1';
