import { action, computed, makeObservable, observable } from 'mobx';
import { RelayCommand } from 'mvvm-mobx';

/**
 * Whether a right pane is shown in its own window. `isDetachAllowed` turning false, as when its
 * experimental feature is turned off, brings the pane back into the page; it must read observables
 * to be tracked. Its owner calls `attach()` on deactivation: the window closes with
 * the page, and reopening it needs the operator's click.
 */
export class DetachablePane {
  @observable private isDetachRequested = false;

  readonly detachCommand = new RelayCommand(
    () => this.setDetachRequested(true),
    () => this.canDetach && !this.isDetached
  );

  readonly attachCommand = new RelayCommand(
    () => this.attach(),
    () => this.isDetached
  );

  constructor(private readonly isDetachAllowed: () => boolean) {
    makeObservable(this);
  }

  @computed get canDetach(): boolean {
    return this.isDetachAllowed();
  }

  @computed get isDetached(): boolean {
    return this.isDetachRequested && this.canDetach;
  }

  attach(): void {
    this.setDetachRequested(false);
  }

  @action private setDetachRequested(isRequested: boolean): void {
    this.isDetachRequested = isRequested;
  }
}
