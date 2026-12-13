import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { PaneViewModelBase, RoutesManager } from 'mvvm-lib-local';
import { Nusach, PrayerNames, TelemetryService, type PrayerInfo } from '@praypal/contracts';
import { t } from '../../../i18n';
import { PrayersManager } from '../../../managers/prayers/PrayersManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { AppRoutes } from '../../app-routes';
import { kiddushLevanahTitle } from '../../common/day-items';
import { formatTimeRange } from '../../common/format';
import { ListItemViewModel } from '../../common/ListItemViewModel';
import { goToTarget, openPage, openText, type OpenTarget } from '../../common/open-target';

/** Remembers whether the tip about the jump list is open (the Xamarin Preferences key). */
const SHOW_HEADERS_INSTRUCTION_KEY = 'ShowHeadersInstruction';

/** The prayers and blessings tab (`PrayersViewModel.cs`). */
@injectable()
export class PrayersViewModel extends PaneViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable.ref items: readonly ListItemViewModel[] = [];
    @observable showHeadersInstruction = true;

    readonly openCommand: RelayCommand<OpenTarget>;
    readonly toggleHeadersInstructionCommand: RelayCommand;

    constructor(
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(PrayersManager) private readonly prayersManager: PrayersManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(RoutesManager) private readonly routesManager: RoutesManager,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger);
        this.openCommand = new RelayCommand((target) =>
            goToTarget(target, this.routesManager, this.telemetry, 'Opened prayer', 'prayer'),
        );
        this.toggleHeadersInstructionCommand = new RelayCommand(() => this.toggleHeadersInstruction());
        makeObservable(this);
        handleActiveAwareWithCallback(this, () => void this.load());
    }

    get title(): string {
        return t('PrayersAndGracesTitle');
    }

    private async load(): Promise<void> {
        try {
            const instruction = await this.settingsManager.getValue(SHOW_HEADERS_INSTRUCTION_KEY);
            runInAction(() => (this.showHeadersInstruction = instruction !== 'false'));
            await this.buildItems();
        } catch (error) {
            this.logger.error('Failed to build the prayers list.', error instanceof Error ? error : undefined);
        }
    }

    private async buildItems(): Promise<void> {
        const [shacharit, mincha, arvit, chanukahNights] = await Promise.all([
            this.zmanimManager.getShacharitInfo(),
            this.zmanimManager.getMinchaInfo(),
            // The Xamarin app showed Mincha's time for Arvit too.
            this.zmanimManager.getArvitInfo(),
            this.zmanimManager.getChanukahNights(),
        ]);
        const arvitTitle = this.settingsManager.get('nusach') === Nusach.Ashkenaz ? t('MaarivTitle') : t('ArvitTitle');

        const rows: [string, OpenTarget, PrayerInfo | undefined][] = [
            [t('ShacharitTitle'), openText(PrayerNames.Shacharit), shacharit],
            [t('BirkatHamazonTitle'), openText(PrayerNames.BirkatHamazon), undefined],
            [t('MeeinShaloshTitle'), openPage(AppRoutes.meeinShalosh, PrayerNames.MeeinShalosh), undefined],
            [t('MinchaTitle'), openText(PrayerNames.Mincha), mincha],
            [arvitTitle, openText(PrayerNames.Arvit), arvit],
            [t('TfilatHaderechTitle'), openText(PrayerNames.TfilatHaDerech), undefined],
            [t('BedtimeShmaTitle'), openText(PrayerNames.BedtimeShma), undefined],
            [kiddushLevanahTitle(this.settingsManager.get('nusach')), openText(PrayerNames.KiddushLevanah), undefined],
        ];

        // From midday before the first night until midday after the last (the candles may be for last night or tonight).
        if (chanukahNights.length) {
            rows.push([t('HadlakatNerotHannukahTitle'), openText(PrayerNames.HannukahCandles), undefined]);
        }

        const items = rows
            // A text missing from the user's nusach (such as Arvit in nusach Baladi) isn't listed.
            .filter(([, target]) => target.kind !== 'text' || this.prayersManager.hasText(target.textName))
            .map(([title, target, time]) =>
                ListItemViewModel.action(title, time && formatTimeRange(time.start, time.end), this.openCommand, target),
            );

        runInAction(() => (this.items = items));
    }

    @action private toggleHeadersInstruction(): void {
        this.showHeadersInstruction = !this.showHeadersInstruction;
        void this.settingsManager.setValue(SHOW_HEADERS_INSTRUCTION_KEY, String(this.showHeadersInstruction));
    }
}
