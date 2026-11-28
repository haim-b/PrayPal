import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { InteractionManager } from 'mvvm-mobx';
import { RoutesManager } from 'mvvm-lib-local';
import { t } from '../../../i18n';
import { PageViewModelBase } from '../../common/PageViewModelBase';

/** About the app (`AboutView.xaml`). */
@injectable()
export class AboutViewModel extends PageViewModelBase {
    readonly heading = t('AboutViewTitle');
    readonly paragraphs = [t('AboutText1'), t('AboutText2')];
    readonly version = import.meta.env.VITE_APP_VERSION ?? '';

    constructor(
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
    }

    get title(): string {
        return t('AboutCommandTitle');
    }
}
