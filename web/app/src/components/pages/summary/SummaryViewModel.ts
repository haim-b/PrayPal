import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { PaneViewModelBase, RoutesManager } from 'mvvm-lib-local';
import { Prayer, PrayerNames, TelemetryService } from '@praypal/contracts';
import {
    createJewishCalendar,
    formatHebrewDate,
    getDafYomi,
    getMoedTitleKey,
    getParasha,
    jewishCalendarToDate,
    type JewishCalendar,
} from '@praypal/content';
import { t, tf } from '../../../i18n';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { createOmerItem, createPrayerItems } from '../../common/day-items';
import { formatDayName, formatTime, formatTimeRange } from '../../common/format';
import { ListGroupViewModel, ListItemViewModel } from '../../common/ListItemViewModel';
import { goToTarget, openText, type OpenTarget } from '../../common/open-target';

/** How often the summary is rebuilt while it is shown, so "now" stays current. */
const REFRESH_MS = 60 * 1000;

/** The first tab: what to pray now, today's times and this week's Parasha (`SummaryPageViewModel.cs`). */
@injectable()
export class SummaryViewModel extends PaneViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable.ref groups: readonly ListGroupViewModel[] = [];
    @observable dateTitle: string | undefined = undefined;
    /** Shown when the times are for Jerusalem, because the device location is off. */
    @observable locationNotice: string | undefined = undefined;

    readonly openCommand: RelayCommand<OpenTarget>;

    private refreshTimer: ReturnType<typeof setInterval> | undefined;

    constructor(
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(RoutesManager) private readonly routesManager: RoutesManager,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger);
        this.openCommand = new RelayCommand((target) => this.open(target));
        makeObservable(this);
        handleActiveAwareWithCallback(
            this,
            () => this.activate(),
            () => this.deactivate(),
        );
    }

    get title(): string {
        return t('SummaryViewTitle');
    }

    @action private activate(): void {
        void this.refresh();
        this.refreshTimer = setInterval(() => void this.refresh(), REFRESH_MS);
    }

    @action private deactivate(): void {
        clearInterval(this.refreshTimer);
        this.refreshTimer = undefined;
    }

    private async refresh(): Promise<void> {
        try {
            await this.build();
        } catch (error) {
            this.logger.error('Failed to generate times.', error instanceof Error ? error : undefined);
        }
    }

    private async build(): Promise<void> {
        const now = new Date();
        const { isDeviceLocation } = await this.zmanimManager.getPosition();
        const jc = (await this.zmanimManager.getDayInfo(undefined, now)).jewishCalendar;

        const nowItems = await this.getNowItems(jc, now);
        const nowTitles = new Set(nowItems.map((item) => item.title));
        const todayItems = (await this.getTodayItems(jc)).filter((item) => !nowTitles.has(item.title));
        const weekItems = await this.getWeekItems(jc, now);

        runInAction(() => {
            this.locationNotice = isDeviceLocation ? undefined : t('JerusalemTimesNotice');
            this.groups = [
                new ListGroupViewModel(t('SummaryNowTitle'), nowItems),
                new ListGroupViewModel(t('SummaryTodayTitle'), todayItems),
                new ListGroupViewModel(t('SummaryThisWeekTitle'), weekItems),
            ];
            this.dateTitle = `${formatDayName(jewishCalendarToDate(jc))}, ${formatHebrewDate(jc)}`;
        });
    }

    private async getNowItems(jc: JewishCalendar, now: Date): Promise<ListItemViewModel[]> {
        const nusach = this.settingsManager.get('nusach');
        const items: ListItemViewModel[] = [];
        const current = await this.zmanimManager.getCurrentPrayer(now);

        if (current && current.prayer !== Prayer.Mussaf) {
            items.push(...createPrayerItems(current, nusach, this.openCommand));

            if (current.prayer === Prayer.Arvit) {
                if (jc.isChanukah()) {
                    items.push(
                        ListItemViewModel.action(
                            t('Chanuka' + jc.getDayOfChanukah()),
                            formatTimeRange(current.start, current.end),
                            this.openCommand,
                            openText(PrayerNames.HannukahCandles),
                        ),
                    );
                }

                // The Xamarin app passed the title as the text name here, so this row opened nothing.
                items.push(ListItemViewModel.action(t('BedtimeShmaTitle'), undefined, this.openCommand, openText(PrayerNames.BedtimeShma)));
            }
        }

        items.push(
            ListItemViewModel.action(t('BirkatHamazonTitle'), undefined, this.openCommand, openText(PrayerNames.BirkatHamazon)),
        );

        return items;
    }

    private async getTodayItems(jc: JewishCalendar): Promise<ListItemViewModel[]> {
        const nusach = this.settingsManager.get('nusach');
        const date = jewishCalendarToDate(jc);
        const items: ListItemViewModel[] = [];

        const moedKey = getMoedTitleKey(jc, true);
        if (moedKey) {
            items.push(ListItemViewModel.info(t(moedKey)));
        }

        items.push(ListItemViewModel.info(this.getDafYomiText(jc), t('DafYomiTitle')));

        items.push(...createPrayerItems(await this.zmanimManager.getShacharitInfo(date), nusach, this.openCommand));
        items.push(...createPrayerItems(await this.zmanimManager.getMinchaInfo(date), nusach, this.openCommand));
        items.push(...createPrayerItems(await this.zmanimManager.getArvitInfo(date), nusach, this.openCommand));

        const sunrise = await this.zmanimManager.getSunrise();
        if (sunrise) {
            items.push(ListItemViewModel.info(t('Sunrise'), formatTime(sunrise)));
        }

        const sunset = await this.zmanimManager.getSunset();
        if (sunset) {
            items.push(ListItemViewModel.info(t('Sunset'), formatTime(sunset)));
        }

        const omer = createOmerItem(jc);
        if (omer) {
            items.push(omer);
        }

        return items;
    }

    private async getWeekItems(jc: JewishCalendar, now: Date): Promise<ListItemViewModel[]> {
        const items: ListItemViewModel[] = [];

        try {
            const parasha = getParasha(jc);
            if (parasha) {
                items.push(ListItemViewModel.info(tf('ParashaNameTitleFormat', parasha)));
            }
        } catch (error) {
            this.logger.error('Failed to calculate the Parasha.', error instanceof Error ? error : undefined);
        }

        const candleLighting = await this.zmanimManager.getCandleLighting(now);
        if (candleLighting) {
            items.push(ListItemViewModel.info(t('KnissatShabbat'), formatTime(candleLighting)));
        }

        return items;
    }

    /** Today's daf; after sunset, the civil day's daf, with its date. */
    private getDafYomiText(jc: JewishCalendar): string {
        const civil = createJewishCalendar(new Date(), this.settingsManager.get('isInIsrael'));

        if (civil.getJewishDayOfMonth() === jc.getJewishDayOfMonth() && civil.getJewishMonth() === jc.getJewishMonth()) {
            return getDafYomi(civil);
        }

        return `${getDafYomi(civil)} (${formatHebrewDate(civil)})`;
    }

    private open(target: OpenTarget): void {
        goToTarget(target, this.routesManager, this.telemetry, 'Opened prayer', 'prayer');
    }
}
