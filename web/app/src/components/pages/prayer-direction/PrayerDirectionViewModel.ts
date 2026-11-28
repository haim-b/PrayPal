import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { InteractionManager } from 'mvvm-mobx';
import { factory, RoutesManager } from 'mvvm-lib-local';
import { t } from '../../../i18n';
import { PageViewModelBase } from '../../common/PageViewModelBase';
import { CompassViewModel } from './CompassViewModel';

/** The prayer direction page; its compass runs while the page shows it. */
@injectable()
export class PrayerDirectionViewModel extends PageViewModelBase {
    readonly compass: CompassViewModel;

    constructor(
        @inject(factory(CompassViewModel)) compassFactory: () => CompassViewModel,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        this.compass = compassFactory();
    }

    get title(): string {
        return t('PrayingDirectionTitle');
    }
}
