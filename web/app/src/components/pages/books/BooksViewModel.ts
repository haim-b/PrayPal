import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { PaneViewModelBase, RoutesManager } from 'mvvm-lib-local';
import { BookNames, TelemetryService } from '@praypal/contracts';
import { t } from '../../../i18n';
import { AppRoutes } from '../../app-routes';
import { ListItemViewModel } from '../../common/ListItemViewModel';
import { goToTarget, openPage, openText, type OpenTarget } from '../../common/open-target';

/** The books tab (`BooksViewModel.cs`). */
@injectable()
export class BooksViewModel extends PaneViewModelBase {
    readonly openCommand: RelayCommand<OpenTarget>;
    readonly items: readonly ListItemViewModel[];

    constructor(
        @inject(RoutesManager) private readonly routesManager: RoutesManager,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger);
        this.openCommand = new RelayCommand((target) =>
            goToTarget(target, this.routesManager, this.telemetry, 'Opened book', 'book'),
        );
        this.items = [
            ListItemViewModel.action(t('TehillimTitle'), undefined, this.openCommand, openPage(AppRoutes.psalms, BookNames.Psalms)),
            ListItemViewModel.action(t('BibleTitle'), undefined, this.openCommand, openPage(AppRoutes.bible, 'Bible')),
            ListItemViewModel.action(t('IgerretHarambanTitle'), undefined, this.openCommand, openText(BookNames.IggerretHaramban)),
        ];
    }

    get title(): string {
        return t('BooksTitle');
    }
}
