import { useContainer } from 'inversify-react';
import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { ViewModelRoute } from './ViewModelRoute';
import { isRouteParamsAware } from './RouteParamsAware';

/**
 * The route's view model instance, resolving its `viewModelType` from the container when it has one.
 * A `RouteParamsAware` view model receives the route's URL params; when they change, a new view model is resolved.
 */
export function useRouteViewModel(route: ViewModelRoute): unknown {
    const container = useContainer();
    const params = useParams();
    const paramsKey = JSON.stringify(params);

    return useMemo(
        () => {
            const viewModel = route.viewModelType !== undefined ? container.get(route.viewModelType) : route.viewModel;

            if (isRouteParamsAware(viewModel)) {
                viewModel.setRouteParams(params);
            }

            return viewModel;
        },
        // `params` is a new object on every render; `paramsKey` tracks its content.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [route.viewModelType, route.viewModel, container, paramsKey]
    );
}
