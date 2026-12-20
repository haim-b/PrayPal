import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { RoutesManager } from 'mvvm-lib-local';
import { BookNames, TelemetryService } from '@praypal/contracts';
import { TORAH_BOOKS } from '@praypal/content';
import { t } from '../../../i18n';
import { ListItemViewModel } from '../../common/ListItemViewModel';
import { goToTarget, openText, type OpenTarget } from '../../common/open-target';
import { PageViewModelBase } from '../../common/PageViewModelBase';

/** The books of the Tanakh the app has, opened from the books tab: the five books of the Torah. */
@injectable()
export class BibleViewModel extends PageViewModelBase {
    readonly openCommand: RelayCommand<OpenTarget>;
    readonly items: readonly ListItemViewModel[];

    constructor(
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        this.openCommand = new RelayCommand((target) => goToTarget(target, this.routesManager, this.telemetry, 'Opened book', 'book'));
        this.items = TORAH_BOOKS.map((book) =>
            ListItemViewModel.action(t(`${book}Title`), undefined, this.openCommand, openText(BookNames.Torah, book)),
        );
    }

    get title(): string {
        return t('BibleTitle');
    }
}
