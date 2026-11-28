import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { PaneViewModelBase, RoutesManager } from 'mvvm-lib-local';
import { TelemetryService } from '@praypal/contracts';
import { t } from '../../../i18n';
import { AppRoutes } from '../../app-routes';
import { ListItemViewModel } from '../../common/ListItemViewModel';
import { goToTarget, openPage, type OpenTarget } from '../../common/open-target';

/** The tools tab (`ToolsPageViewModel.cs`). */
@injectable()
export class ToolsViewModel extends PaneViewModelBase {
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
            goToTarget(target, this.routesManager, this.telemetry, 'Opened tool', 'tool'),
        );
        this.items = [
            ListItemViewModel.action(t('CalendarTitle'), undefined, this.openCommand, openPage(AppRoutes.calendar, 'Calendar')),
            ListItemViewModel.action(
                t('PrayingDirectionTitle'),
                undefined,
                this.openCommand,
                openPage(AppRoutes.prayerDirection, 'PrayerDirection'),
            ),
            ListItemViewModel.action(t('UnitsTitle'), undefined, this.openCommand, openPage(AppRoutes.units, 'Units')),
        ];
    }

    get title(): string {
        return t('ToolsTitle');
    }
}
