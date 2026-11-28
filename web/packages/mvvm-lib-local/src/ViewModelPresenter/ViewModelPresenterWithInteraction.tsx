import { observer } from 'mobx-react-lite';
import React from 'react';
import { ViewModelPresenter } from './ViewModelPresenter';
import { ViewModelInteractions } from '../interaction/InteractionModalHandler';
import { BoxProps } from '@chakra-ui/react';
import { PropsWithViewModel } from 'mvvm-lib';

/**
 * This component is used to render a view model with general components that accompany most of the views such as error modals and side menu.
 */
export const ViewModelPresenterWithInteraction: React.FC<PropsWithViewModel<any> & BoxProps> = observer(({ viewModel }) => { //StyleProps
    return (
        <>
            <ViewModelPresenter viewModel={viewModel}/>
            <ViewModelInteractions viewModel={viewModel} />
        </>
    );
});
