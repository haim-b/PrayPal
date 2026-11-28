import 'reflect-metadata';
import 'core-js/proposals/explicit-resource-management';
import '@fontsource/assistant';
import '@fontsource-variable/noto-sans-hebrew';
import './i18n';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ChakraProvider, LocaleProvider } from '@chakra-ui/react';
import { Provider as IocProvider } from 'inversify-react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppView } from './components/app/AppView';
import { installRipple } from './components/common/ripple';
import { createContainer } from './ioc-container';
import { system } from './theme/system';

document.documentElement.lang = 'he';
document.documentElement.dir = 'rtl';
installRipple();

// One catch-all route: the view models own the pages (`MainViewModel.childViewModels`).
const router = createBrowserRouter([{ path: '*', element: <AppView /> }]);
const container = createContainer(router);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ChakraProvider value={system}>
            <LocaleProvider locale="he-IL">
                <IocProvider container={container}>
                    <RouterProvider router={router} />
                </IocProvider>
            </LocaleProvider>
        </ChakraProvider>
    </StrictMode>,
);
