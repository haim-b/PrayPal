import type { Logger } from 'logger-interface';
import { RelayCommand, type InteractionManager } from 'mvvm-mobx';
import { PaneViewModelBase, type RoutesManager } from 'mvvm-lib-local';

/**
 * A page opened from a tab, with its own header and back button (`PageViewModelBase.cs`, whose pages Xamarin pushed
 * on the navigation stack).
 */
export abstract class PageViewModelBase extends PaneViewModelBase {
    readonly goBackCommand: RelayCommand;

    constructor(
        interactionManager: InteractionManager,
        logger: Logger,
        protected readonly routesManager: RoutesManager,
    ) {
        super(interactionManager, logger);
        this.goBackCommand = new RelayCommand(() => this.routesManager.goBack());
    }

    /** Shown in the page header. */
    abstract get title(): string;
}
