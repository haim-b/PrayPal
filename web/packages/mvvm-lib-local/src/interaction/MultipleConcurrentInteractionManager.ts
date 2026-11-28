import { injectable } from 'inversify';
import { action, makeObservable, observable } from 'mobx';
import type { InteractionManager, InteractionRequest } from 'mvvm-mobx';

export interface PendingInteraction {
  readonly id: number;
  readonly request: InteractionRequest;
}

/**
 * Holds any number of interactions at once, each answered on its own, as toasts need.
 * `SingleConcurrentInteractionManager` replaces its pending request with the next one, which suits modals only.
 */
@injectable()
export class MultipleConcurrentInteractionManager implements InteractionManager {
  @observable.ref pendingRequests: readonly PendingInteraction[] = [];

  private nextId = 1;
  private readonly resolvers = new Map<number, (response: string | void) => void>();

  constructor() {
    makeObservable(this);
  }

  @action requestInteraction(request: InteractionRequest): Promise<string | void> {
    const id = this.nextId++;
    this.pendingRequests = [...this.pendingRequests, { id, request }];
    return new Promise((resolve) => this.resolvers.set(id, resolve));
  }

  /** Answers the interaction `id`; answering one that is no longer pending does nothing. */
  @action respond(id: number, response?: string): void {
    const resolve = this.resolvers.get(id);
    if (!resolve) {
      return;
    }
    this.resolvers.delete(id);
    this.pendingRequests = this.pendingRequests.filter((pending) => pending.id !== id);
    resolve(response);
  }
}

/** The app-wide interactions shown as toasts; bound to a `MultipleConcurrentInteractionManager`. */
export const NotificationsInteractionManager = Symbol.for('NotificationsInteractionManager');
