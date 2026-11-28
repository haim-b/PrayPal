import { matchPath, PathMatch, useLocation, useParams } from 'react-router-dom';

export interface MatchableRoute {
  path: string;
  matchExactPath?: boolean;
}

export interface RouteMatch<T extends MatchableRoute> {
  route: T;
  index: number;
  match: PathMatch;
}

/** The first route under `basePath` that matches `pathname`, picked in order as react-router v5's `Switch` did. */
export function findMatchingRoute<T extends MatchableRoute>(
  routes: readonly T[],
  pathname: string,
  basePath: string
): RouteMatch<T> | undefined {
  for (const [index, route] of routes.entries()) {
    const match = matchPath({ path: joinPaths(basePath, route.path), end: !!route.matchExactPath }, pathname);
    if (match) {
      return { route, index, match };
    }
  }
  return undefined;
}

export function joinPaths(basePath: string, path: string): string {
  return `${basePath.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

/**
 * The path of the splat route (`path/*`) this is rendered in, without the part the splat matched.
 * (`useResolvedPath('.')` gave this in react-router 6; from react-router 7 it includes the splat.)
 */
export function useSplatRouteBasePath(): string {
  const { pathname } = useLocation();
  const splat = useParams()['*'] ?? '';
  const base = splat && pathname.endsWith(splat) ? pathname.slice(0, pathname.length - splat.length) : pathname;
  return base.replace(/\/+$/, '') || '/';
}
