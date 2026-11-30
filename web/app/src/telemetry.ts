/** Sentry's DSN in release builds that have one (`VITE_SENTRY_DSN`); without it, reporting goes to the console. */
export const sentryDsn: string | undefined = (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) || undefined;
