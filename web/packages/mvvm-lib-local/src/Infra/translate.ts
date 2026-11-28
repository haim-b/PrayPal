import i18next from 'i18next';

/**
 * Translates a resource key with the app's i18next instance.
 * Local replacement for the `translate` function of the original monorepo's contracts package.
 */
export function translate(key: string, options?: Record<string, unknown>): string {
    return i18next.t(key, options ?? {}) as string;
}
