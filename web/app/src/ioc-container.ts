import { Container } from 'inversify';
import { DataTemplatesRegistry, DataTemplatesRegistryImpl } from 'mvvm-lib';
import { AutoFactoryPlugin, ROUTER, RouterRoutesManager, RoutesManager, type AppRouter } from 'mvvm-lib-local';
import { AppViewModel } from './components/app/AppViewModel';
import { registerManagers } from './ioc-managers-container';
import { registerServices } from './ioc-services-container';
import { VIEW_MODEL_VIEW_MAP } from './view-model-view-mapping';

/**
 * The app's container. View models are bound by `autobind` (transient), and `factory(Foo)` resolves to
 * `() => container.get(Foo)` through `AutoFactoryPlugin`.
 */
export function createContainer(router: AppRouter): Container {
    const container = new Container({ autobind: true, defaultScope: 'Transient' });

    registerServices(container);
    registerManagers(container);

    container.bind<Container>(Container).toConstantValue(container);
    container.bind<AppRouter>(ROUTER).toConstantValue(router);
    container.bind<RoutesManager>(RoutesManager).to(RouterRoutesManager).inSingletonScope();
    container.bind(AppViewModel).toSelf().inSingletonScope();

    container.bind<DataTemplatesRegistry>(DataTemplatesRegistry).to(DataTemplatesRegistryImpl).inSingletonScope();
    const templates = container.get<DataTemplatesRegistry>(DataTemplatesRegistry);
    for (const { viewModel, component } of VIEW_MODEL_VIEW_MAP) {
        templates.registerTemplate(viewModel, component);
    }

    container.register(AutoFactoryPlugin);

    return container;
}
