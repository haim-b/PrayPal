/**
 * Absolute routes, for `RoutesManager.goTo`. The relative paths in `MainViewModel.childViewModels` are the source;
 * these must match them.
 */
export const AppRoutes = {
    summary: '/summary',
    prayers: '/prayers',
    books: '/books',
    tools: '/tools',
    settings: '/settings',
    /** `startAt`: the paragraph to open the text at (the Psalms chapter). */
    text: '/text/:textName/:textParam?/:startAt?',
    psalms: '/psalms',
    bible: '/bible',
    meeinShalosh: '/meein-shalosh',
    calendar: '/calendar',
    prayerDirection: '/prayer-direction',
    units: '/units',
    about: '/about',
} as const;

/** The params of a text route. Unset optional params are left out of the URL. */
export function textRouteParams(textName: string, textParam?: string, startAt?: number): Record<string, string> {
    const params: Record<string, string> = { textName };
    if (textParam !== undefined) {
        params.textParam = textParam;
        if (startAt !== undefined) {
            params.startAt = String(startAt);
        }
    }
    return params;
}
