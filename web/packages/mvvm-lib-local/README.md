# mvvm-lib-local (vendored)

Copied from `I:\apx\mvvm-lib-local\mvvm-lib-local`. Local edits, so it builds without the original monorepo:

| Original import | File | Replaced by |
|---|---|---|
| `translate` (monorepo contracts package) | `src/PaneViewModelBase.ts`, `src/ErrorBoundry/ErrorBoundary.tsx` | `src/Infra/translate.ts` (delegates to `i18next.t`) |
| `UnauthenticatedException`, `AcknowledgementRequiredException` (monorepo exceptions package) | `src/PaneViewModelBase.ts` | `src/Infra/exceptions.ts` |
| `Tooltip` from the monorepo's design system | `src/TextWithOverflow.tsx` | `src/Infra/Tooltip.tsx` (Chakra v3 snippet) |

- `tsconfig.json` extends `web/tsconfig.base.json`; the `ui-lib` path mapping was dropped.
- `src/interaction/MultipleConcurrentInteractionManager.ts`: `import type` for the mvvm-mobx types, as `isolatedModules` + `emitDecoratorMetadata` require.
- Added `package.json` (peer dependencies) and this README.

## Added feature: route params

- `src/routes/RouteParamsAware.ts`: `RouteParamsAware` interface (`setRouteParams(params)`) and `isRouteParamsAware`.
- `src/routes/useRouteViewModel.ts`: passes `useParams()` to a `RouteParamsAware` view model, and resolves a new view model when the params change.

## Other PrayPal edits

- `src/KnownIcons.ts`: PrayPal's icon names replace halo-fe's (`Warning` stays, `ToastInteractionHandler` uses it).
- `src/navigation/route-matching.ts`: added `useSplatRouteBasePath()`, used by `useRouteNavigation` and `ViewModelRoutes`
  in place of `useResolvedPath('.')`. In react-router 7 a relative path in a splat route resolves against the whole URL,
  so no route ever matched: every page had the same transition key, and the slide animation looped.
- `src/navigation/RoutesManager.ts`: added `goBack(fallbackRoute?)`, for pages with a back button. It goes to the
  fallback when the page was opened directly (a deep link), so the back button never leaves the app.

## What the app must provide

- Translation keys: `app.common.Error`, `app.common.viewFailed`, `app.common.tryAgain`.
- Chakra theme (`app/src/theme/system.ts`, typings via `npm run theme:types`): Button `variant="secondary"`, Toast `size` (`regular` / `compact`) and `source` (`live` / `replay`) variants, and the `primary` / `textLightGray` colors.
