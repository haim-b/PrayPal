import 'reflect-metadata';
import 'core-js/proposals/explicit-resource-management';
import '@fontsource/assistant';
import '@fontsource-variable/noto-sans-hebrew';
import './assets/fonts/praypal-hebrew.css';
import './i18n';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ChakraProvider, LocaleProvider } from '@chakra-ui/react';
import { Provider as IocProvider } from 'inversify-react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { initSentry } from '@praypal/proxies';
import { ErrorBoundary } from 'mvvm-lib-local';
import { AppView } from './components/app/AppView';
import { installRipple } from './components/common/ripple';
import { createContainer } from './ioc-container';
import { sentryDsn } from './telemetry';
import { system } from './theme/system';

if (sentryDsn) {
    initSentry(sentryDsn, import.meta.env.VITE_APP_VERSION);
}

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
                    {/* Catches what the per-page boundaries don't (the app shell itself), and reports it. */}
                    <ErrorBoundary>
                        <RouterProvider router={router} />
                    </ErrorBoundary>
                </IocProvider>
            </LocaleProvider>
        </ChakraProvider>
    </StrictMode>,
);
