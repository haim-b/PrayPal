import { injectable } from 'inversify';
import { RouteParams, RoutesManager } from 'mvvm-lib';
import { generatePath } from 'react-router';
import { MvvmBridge } from '../MvvmBridge';

@injectable()
export class RoutesManagerImpl implements RoutesManager {
    formatRoute(routeTemplate: string, params: RouteParams = {}): string {
        const path = routeTemplate;
        return generatePath(path, params);
    }

    navigateTo(route: string, params?: RouteParams): void {
        MvvmBridge.navigate(this.formatRoute(route, params ?? {}));
    }
}