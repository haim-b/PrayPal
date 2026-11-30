import i18next from 'i18next';
import { csFormat } from '@praypal/content';
import he from './he.json';
import heApp from './he-app.json';

/**
 * `he.json` is generated from the Xamarin .resx files. `he-app.json` has the strings that are new in this app, or that
 * replace the Xamarin text; its `app.common.*` keys are the ones mvvm-lib-local reads.
 */
export const resources = { ...he, ...heApp };

void i18next.init({
    lng: 'he',
    fallbackLng: 'he',
    resources: { he: { translation: resources } },
    interpolation: { escapeValue: false },
    initAsync: false,
});

/** A translated string. */
export function t(key: string): string {
    return i18next.t(key);
}

/** A translated .NET format string (`{0}`), filled with `args`. */
export function tf(key: string, ...args: unknown[]): string {
    return csFormat(i18next.t(key), ...args);
}
