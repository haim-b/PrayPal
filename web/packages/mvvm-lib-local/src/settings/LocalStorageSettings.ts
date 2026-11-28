import { action, makeObservable, observable } from 'mobx';

/**
 * Options kept per browser under one `localStorage` key. Changes made in another tab of this
 * origin are picked up as they happen, so a settings page open in a second tab applies at once.
 */
export abstract class LocalStorageSettings<T extends object> {
  @observable.ref options: T;

  protected constructor(
    private readonly storageKey: string,
    private readonly defaults: T
  ) {
    this.options = this.parse(localStorage.getItem(storageKey));
    makeObservable(this);
    // Fired only in the other tabs of this origin, never in the tab that wrote the change.
    window.addEventListener('storage', ({ key, newValue }) => {
      if (key === storageKey || key === null) {
        this.setOptions(this.parse(newValue));
      }
    });
  }

  @action update(changes: Partial<T>): void {
    this.setOptions({ ...this.options, ...changes });
    localStorage.setItem(this.storageKey, JSON.stringify(this.options));
  }

  /** Back to the defaults here and, through the `storage` event, in every other tab. */
  @action reset(): void {
    this.setOptions(this.defaults);
    localStorage.removeItem(this.storageKey);
  }

  @action private setOptions(options: T): void {
    this.options = options;
  }

  private parse(stored: string | null): T {
    try {
      return stored ? { ...this.defaults, ...(JSON.parse(stored) as Partial<T>) } : this.defaults;
    } catch {
      return this.defaults;
    }
  }
}
