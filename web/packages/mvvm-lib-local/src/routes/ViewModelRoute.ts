import { ServiceIdentifier } from 'inversify';

interface ViewModelRouteBase {
    /** Relative to the parent route, e.g. 'global' or ':sensorId/config'. */
    path: string;
}

/** Resolved from the container each time the route mounts; its lifetime follows the binding's scope. */
export interface ViewModelTypeRoute extends ViewModelRouteBase {
    viewModelType: ServiceIdentifier;
    viewModel?: never;
}

/** Lives as long as whoever created it, typically the parent view model. */
export interface ViewModelInstanceRoute extends ViewModelRouteBase {
    viewModel: unknown;
    viewModelType?: never;
}

export type ViewModelRoute = ViewModelTypeRoute | ViewModelInstanceRoute;
