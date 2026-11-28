import { inject, injectable } from 'inversify';
import { createBrowserRouter, generatePath } from 'react-router-dom';

export type AppRouter = ReturnType<typeof createBrowserRouter>;

export const ROUTER = Symbol.for('Router');

/** Navigation for view models, so that views never navigate by themselves. */
export interface RoutesManager {
  /** `route` is absolute and may hold `:param` placeholders, filled from `params`. */
  goTo(route: string, params?: Record<string, string>): void;
  /**
   * Goes back one entry in the history, like a page's back button. When this page was the first one opened
   * (a deep link), goes to `fallbackRoute` instead, replacing the current entry.
   */
  goBack(fallbackRoute?: string): void;
}

export const RoutesManager = Symbol.for('RoutesManager');

@injectable()
export class RouterRoutesManager implements RoutesManager {

  private readonly router: AppRouter;

  constructor(@inject(ROUTER) router: AppRouter) {
    if (router === undefined) {
      throw new Error('Router is not provided.');
    }

    this.router = router;
  }

  goTo(route: string, params: Record<string, string> = {}): void {
    void this.router.navigate(generatePath(route, params));
  }

  goBack(fallbackRoute = '/'): void {
    // The data routers keep the position in the session's history in `history.state.idx`.
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;

    if (index > 0) {
      void this.router.navigate(-1);
    } else {
      void this.router.navigate(fallbackRoute, { replace: true });
    }
  }
}
