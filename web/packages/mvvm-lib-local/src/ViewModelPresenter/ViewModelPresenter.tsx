import { useInjection } from 'inversify-react';
import { observer } from 'mobx-react-lite';
import React, { useEffect } from 'react';
import { ErrorBoundary } from '../ErrorBoundry/ErrorBoundary';
import { DataTemplatesRegistry, handleActiveAware } from 'mvvm-lib';
import { BoxProps, Text } from '@chakra-ui/react';

interface ViewModelComponentProps extends BoxProps  { //StyleProps
    viewModel: unknown;
    [prop: string]: unknown;
}

/**
 * Renders the View registered for the view model's class, and marks an `ActiveAware` view model active for as
 * long as it is presented. A View that throws is replaced by an error message, leaving the rest of the page working.
 */
export const ViewModelPresenter: React.FC<ViewModelComponentProps> = observer(({ viewModel, ...props }) => {
    useEffect(() => handleActiveAware(viewModel), [viewModel]);

    const registry = useInjection<DataTemplatesRegistry>(DataTemplatesRegistry);
    if (viewModel === undefined || viewModel === null) {
        return undefined;
    }

    if (typeof viewModel === 'string') {
        return (<Text whiteSpace='pre-wrap' {...props}>{ viewModel }</Text>);
    }

    if (typeof viewModel === 'number') {
        return (<Text whiteSpace='pre-wrap' {...props}>{ viewModel.toLocaleString() }</Text>);
    }

    const Component = registry.getComponentForViewModel(viewModel.constructor);
    if (!Component) {
        throw new Error(`Could not find View for ${viewModel.constructor.name}`);
    }

    return (
        <ErrorBoundary resetKey={viewModel}>
            <Component viewModel={viewModel} {...props} />
        </ErrorBoundary>
    );
});
