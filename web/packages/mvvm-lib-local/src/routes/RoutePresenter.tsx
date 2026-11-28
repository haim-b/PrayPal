import { useEffect } from 'react';
import { Initializable, handleActiveAware } from 'mvvm-lib';
import { ViewModelPresenterWithInteraction } from '../ViewModelPresenter';
import { ViewModelRoute } from './ViewModelRoute';
import { useRouteViewModel } from './useRouteViewModel';

export const RoutePresenter = (props: ViewModelRoute) => {
    const viewModel = useRouteViewModel(props);

    useEffect(() => {
        if (typeof (viewModel as Initializable)?.initialize === 'function') {
            const result = (viewModel as Initializable).initialize();

            if (typeof result === 'function') {
                return result;
            }
            else if (result instanceof Promise) {
                return async () => {
                    const cleanup = await result;
                    typeof cleanup === 'function' && cleanup.call(viewModel);
                }
            }
        }
        return undefined;
    }, []);
 
    useEffect(() => {
        //(parentViewModel as HasChild)?.setChild?.call(parentViewModel, viewModel as object);

        
        return handleActiveAware(viewModel);
    }, []);

    // Should come after useEffect to prevent React's error of wrong hook call count:
    if (!viewModel) {
        return undefined;
    }

    return <ViewModelPresenterWithInteraction viewModel={viewModel} />;
};
