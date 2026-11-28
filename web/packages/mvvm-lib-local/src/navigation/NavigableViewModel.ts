import { ViewModelRoute } from '../routes';
import { IconSource, IconSourceType } from '../IconSource';

interface NavigationInfo {
  /** Already translated text or a view model. */
  title: unknown;
  /** Defaults to `path`; needed when `path` has params. */
  link?: string;
  /** Matches only the path itself, not the paths nested below it. */
  matchExactPath?: boolean;
  /** For menus that show one, such as the side bar. */
  icon?: IconSource<IconSourceType>;
  /** Reachable by URL only; left out of tab strips and menus. */
  hidden?: boolean;
}

/** A child view model, given as an instance or a type, reachable through its own URL segment under the parent's route. */
export type NavigableViewModel = ViewModelRoute & NavigationInfo;
