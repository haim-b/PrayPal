import { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useRouteViewModel } from '../routes';
import { ViewModelInteractions } from '../interaction';
import { ViewModelPresenter } from '../ViewModelPresenter';
import { ComponentsTransition } from './ComponentsTransition';
import { NavigableViewModel } from './NavigableViewModel';
import { RouteNavigation } from './useRouteNavigation';
import { joinPaths, useSplatRouteBasePath } from './route-matching';

interface ViewModelRoutesProps {
  routes: NavigableViewModel[];
  /** Relative to the parent route; shown when the URL matches no route. */
  defaultRoute: string;
  navigation: RouteNavigation<NavigableViewModel>;
  renderRoute?: (viewModel: unknown) => ReactNode;
}

const presentViewModel = (viewModel: unknown) => <ViewModelPresenter viewModel={viewModel} />;

interface RoutedViewModelProps {
  route: NavigableViewModel;
  renderRoute: (viewModel: unknown) => ReactNode;
}

const RoutedViewModel = ({ route, renderRoute }: RoutedViewModelProps) => {
  const viewModel = useRouteViewModel(route);

  return (
    <>
      {renderRoute(viewModel)}
      <ViewModelInteractions viewModel={viewModel} />
    </>
  );
};

/**
 * Presents the view model whose path the URL selects, sliding between them on navigation, and hosts its dialogs
 * beside whatever `renderRoute` draws, so they show even when the View fails.
 * Must be rendered in a splat route (`path/*`); a presented view can nest its own routes one segment deeper.
 */
export const ViewModelRoutes = ({
  routes,
  defaultRoute,
  navigation,
  renderRoute = presentViewModel,
}: ViewModelRoutesProps) => {
  const location = useLocation();
  const defaultPath = joinPaths(useSplatRouteBasePath(), defaultRoute);

  return (
    <ComponentsTransition
      keyForTransition={navigation.matched?.match.pathnameBase}
      direction={navigation.direction}
      unmountOnExit
    >
      <Routes location={location}>
        {routes.map((route) => (
          <Route
            key={route.path}
            path={route.matchExactPath ? route.path : `${route.path}/*`}
            element={<RoutedViewModel route={route} renderRoute={renderRoute} />}
          />
        ))}
        {routes.length > 0 && <Route path="*" element={<Navigate to={defaultPath} replace />} />}
      </Routes>
    </ComponentsTransition>
  );
};
