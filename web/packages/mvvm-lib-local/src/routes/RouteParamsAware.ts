export type RouteParams = Readonly<Record<string, string | undefined>>;

/**
 * A route view model that receives the route's URL params (e.g. `text/:textName`).
 * `useRouteViewModel` calls `setRouteParams` after resolving the view model, and resolves a new
 * view model when the params change, so views never read the URL themselves.
 */
export interface RouteParamsAware {
    setRouteParams(params: RouteParams): void;
}

export function isRouteParamsAware(viewModel: unknown): viewModel is RouteParamsAware {
    return typeof (viewModel as Partial<RouteParamsAware> | null | undefined)?.setRouteParams === 'function';
}
