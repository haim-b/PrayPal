import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TransitionDirection } from './ComponentsTransition';
import { findMatchingRoute, MatchableRoute, RouteMatch, useSplatRouteBasePath } from './route-matching';

export interface RouteNavigation<T extends MatchableRoute> {
  matched: RouteMatch<T> | undefined;
  /** Forward when the matched route comes later in `routes` than the previous one. */
  direction: TransitionDirection;
}

/** Which of `routes`, relative to the route this is rendered in, the URL currently selects. */
export function useRouteNavigation<T extends MatchableRoute>(routes: readonly T[]): RouteNavigation<T> {
  const { pathname } = useLocation();
  const basePath = useSplatRouteBasePath();
  const matched = findMatchingRoute(routes, pathname, basePath);
  const selectedIndex = matched?.index ?? -1;

  // Derived during render rather than in an effect, so the new key and its direction reach the transition together.
  const [lastNavigation, setLastNavigation] = useState<{ index: number; direction: TransitionDirection }>({
    index: selectedIndex,
    direction: 'forward',
  });
  if (lastNavigation.index !== selectedIndex) {
    setLastNavigation({
      index: selectedIndex,
      direction: selectedIndex < lastNavigation.index ? 'backwards' : 'forward',
    });
  }

  return { matched, direction: lastNavigation.direction };
}
