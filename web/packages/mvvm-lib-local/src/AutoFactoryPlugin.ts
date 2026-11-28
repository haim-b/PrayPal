import { Plugin, PluginApi } from '@inversifyjs/plugin';
import { BindToFluentSyntax, Container, ServiceIdentifier } from 'inversify';
import { extractServiceIdentifierFromFactoryToken, factory, isFactoryToken } from './Infra';

type BindMethod = <T>(serviceIdentifier: ServiceIdentifier<T>) => BindToFluentSyntax<T>;
type GetBindings = (serviceIdentifier: ServiceIdentifier) => Iterable<unknown> | undefined;

/**
 * Creates a `factory(Foo)` binding resolving to `() => container.get(Foo)` for every service.
 *
 * Factory bindings must exist while the planner builds the resolution tree, which `api.onPlan`
 * runs after (and skips for cached plans). With `autobind: true` services are never explicitly
 * bound, so the binding service lookups are wrapped to bind factory tokens lazily on first use.
 */
export class AutoFactoryPlugin extends Plugin<Container> {
  private originalBind!: BindMethod;
  private originalGet!: GetBindings;
  private originalGetNonParent!: GetBindings;
  private readonly bindingInProgress = new Set<string>();

  load(api: PluginApi): void {
    const bindingService = this._context.bindingService;
    this.originalBind = this._container.bind.bind(this._container);
    this.originalGet = bindingService.get.bind(bindingService);
    this.originalGetNonParent = bindingService.getNonParentBindings.bind(bindingService);

    for (const serviceIdentifier of bindingService.getBoundServices()) {
      this.bindFactoryFor(serviceIdentifier);
    }

    bindingService.get = ((serviceIdentifier: ServiceIdentifier) => {
      this.bindRequestedFactory(serviceIdentifier);
      return this.originalGet(serviceIdentifier);
    }) as typeof bindingService.get;

    bindingService.getNonParentBindings = ((serviceIdentifier: ServiceIdentifier) => {
      this.bindRequestedFactory(serviceIdentifier);
      return this.originalGetNonParent(serviceIdentifier);
    }) as typeof bindingService.getNonParentBindings;

    api.define('bind', <T>(serviceIdentifier: ServiceIdentifier<T>): BindToFluentSyntax<T> => {
      const syntax = this.originalBind(serviceIdentifier);
      this.bindFactoryFor(serviceIdentifier);
      return syntax;
    });
  }

  private bindRequestedFactory(serviceIdentifier: ServiceIdentifier): void {
    if (!isFactoryToken(serviceIdentifier) || this.bindingInProgress.has(serviceIdentifier)) {
      return;
    }

    this.bindingInProgress.add(serviceIdentifier);
    try {
      this.bindFactory(serviceIdentifier, extractServiceIdentifierFromFactoryToken(serviceIdentifier));
    } finally {
      this.bindingInProgress.delete(serviceIdentifier);
    }
  }

  private bindFactoryFor(serviceIdentifier: ServiceIdentifier): void {
    if (!isFactoryToken(serviceIdentifier)) {
      this.bindFactory(factory(serviceIdentifier), serviceIdentifier);
    }
  }

  private bindFactory(factoryToken: string, serviceIdentifier: ServiceIdentifier): void {
    if (this.originalGetNonParent(factoryToken) !== undefined) {
      return;
    }

    this.originalBind(factoryToken).toDynamicValue(() => () => this._container.get(serviceIdentifier));
  }
}
