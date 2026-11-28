import type { RoutesManager } from 'mvvm-lib-local';
import type { TelemetryService } from '@praypal/contracts';
import { AppRoutes, textRouteParams } from '../app-routes';

/** What a list row opens: a text, or a page of its own (`PrayerItemViewModel.PageName` / `ViewModelType`). */
export type OpenTarget =
    | { readonly kind: 'text'; readonly textName: string; readonly textParam?: string }
    | { readonly kind: 'page'; readonly route: string; readonly name: string };

export const openText = (textName: string, textParam?: string): OpenTarget => ({ kind: 'text', textName, textParam });

export const openPage = (route: string, name: string): OpenTarget => ({ kind: 'page', route, name });

/** Opens the target and reports it, as the Xamarin app did with `Analytics.TrackEvent("Opened prayer", ...)`. */
export function goToTarget(
    target: OpenTarget,
    routesManager: RoutesManager,
    telemetry: TelemetryService,
    eventName: string,
    propertyName: string,
): void {
    const name = target.kind === 'text' ? target.textName : target.name;
    telemetry.trackEvent(eventName, { [propertyName]: name });

    if (target.kind === 'text') {
        routesManager.goTo(AppRoutes.text, textRouteParams(target.textName, target.textParam));
    } else {
        routesManager.goTo(target.route);
    }
}
