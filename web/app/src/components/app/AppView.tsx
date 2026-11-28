import { Flex, Spinner } from '@chakra-ui/react';
import { useInjection } from 'inversify-react';
import { observer } from 'mobx-react-lite';
import { ToastInteractionHandler, ViewModelInteractions, type ToastIcons } from 'mvvm-lib-local';
import { useColorMode } from '../../theme/useColorMode';
import { getIconFromSource } from '../getIconFromSource';
import { CloseIcon } from '../icons';
import { MainLayout } from '../layout/MainLayout';
import { AppViewModel } from './AppViewModel';

const TOAST_ICONS: ToastIcons = { close: CloseIcon, fromSource: getIconFromSource };

/** The app shell: a loader until the settings are read, then the pages, with the toasts on top. */
export const AppView = observer(() => {
    const vm = useInjection<AppViewModel>(AppViewModel);
    useColorMode(vm.forcedColorMode);

    return (
        <>
            {vm.isInitialized ? (
                <MainLayout />
            ) : (
                <Flex h="100%" align="center" justify="center">
                    <Spinner size="xl" />
                </Flex>
            )}
            <ToastInteractionHandler interactionManager={vm.notifications} icons={TOAST_ICONS} placement="bottom-end" />
            <ViewModelInteractions viewModel={vm} />
        </>
    );
});
