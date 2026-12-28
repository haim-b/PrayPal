import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { PaneViewModelBase, RoutesManager } from 'mvvm-lib-local';
import { Gender, Prayer, PrayerNames, TelemetryService } from '@praypal/contracts';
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
import { LocationManager } from '../../../managers/location/LocationManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { createOmerItem, createPrayerItems, createShabbatItems, kiddushLevanahTitle } from '../../common/day-items';
import { ShmaReminder } from '../../common/ShmaReminder';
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
    /** Shown when the time for Shacharit's Shma is about to pass (issue #55). */

    readonly dismissShmaNoticeCommand: RelayCommand;

    /** Whether the device is travelling, which adds Tfilat HaDerech (issue #53). Checked apart from the build, since a GPS fix is slow. */
    private isTravelling = false;

    readonly openCommand: RelayCommand<OpenTarget>;
    /** Rebuilds now, with a fresh location (issue #51). Resolves when the page is rebuilt; the travelling check may finish later. */
    readonly refreshCommand: RelayCommand;

    private refreshTimer: ReturnType<typeof setInterval> | undefined;
    /** The end of Shma whose warning the user dismissed, so it stays hidden until the next day's. */
    private readonly shmaReminder = new ShmaReminder();

    constructor(
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(LocationManager) private readonly locationManager: LocationManager,
        @inject(RoutesManager) private readonly routesManager: RoutesManager,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger);
        this.openCommand = new RelayCommand((target) => this.open(target));
        this.dismissShmaNoticeCommand = new RelayCommand(() => this.dismissShmaNotice());
        this.refreshCommand = new RelayCommand(() => this.refreshNow());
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
        void this.checkTravelling();
        this.refreshTimer = setInterval(() => {
            void this.refresh();
            void this.checkTravelling();
        }, REFRESH_MS);
    }

    @action private deactivate(): void {
        clearInterval(this.refreshTimer);
        this.refreshTimer = undefined;
    }

    private async refreshNow(): Promise<void> {
        this.locationManager.forgetCached();
        void this.checkTravelling();
        await this.refresh();
    }

    private async refresh(): Promise<void> {
        try {
            await this.build();
        } catch (error) {
            this.logger.error('Failed to generate times.', error instanceof Error ? error : undefined);
        }
    }

    /** The location manager caches the answer, so asking every refresh is cheap. Rebuilds only on a change. */
    private async checkTravelling(): Promise<void> {
        try {
            const travelling = await this.locationManager.isTravelling();
            if (travelling !== this.isTravelling) {
                this.isTravelling = travelling;
                await this.refresh();
            }
        } catch (error) {
            this.logger.error('Failed to check whether the device is travelling.', error instanceof Error ? error : undefined);
        }
    }

    private async build(): Promise<void> {
        const now = new Date();
        const { isDeviceLocation } = await this.zmanimManager.getPosition();
        const jc = (await this.zmanimManager.getDayInfo(undefined, now)).jewishCalendar;

        const nowItems = await this.getNowItems(now);
        const nowTitles = new Set(nowItems.map((item) => item.title));
        const todayItems = (await this.getTodayItems(jc)).filter((item) => !nowTitles.has(item.title));
        const weekItems = await this.getWeekItems(jc, now);
        const endOfShma = (await this.zmanimManager.getShacharitInfo(now))?.endOfShma;

        runInAction(() => {
            this.locationNotice = isDeviceLocation ? undefined : t('JerusalemTimesNotice');
            this.shmaReminder.update(endOfShma, now);
            this.groups = [
                new ListGroupViewModel(t('SummaryNowTitle'), nowItems),
                new ListGroupViewModel(t('SummaryTodayTitle'), todayItems),
                new ListGroupViewModel(t('SummaryThisWeekTitle'), weekItems),
            ];
            this.dateTitle = `${formatDayName(jewishCalendarToDate(jc))}, ${formatHebrewDate(jc)}`;
        });
    }

    private async getNowItems(now: Date): Promise<ListItemViewModel[]> {
        const nusach = this.settingsManager.get('nusach');
        const items: ListItemViewModel[] = [];
        const current = await this.zmanimManager.getCurrentPrayer(now);
        const isArvit = current?.prayer === Prayer.Arvit;

        if (current && current.prayer !== Prayer.Mussaf) {
            items.push(...createPrayerItems(current, nusach, this.openCommand));

            if (isArvit) {
                // The same night the candles text is built for (the earlier one before sunrise, when it may be either).
                const [night] = await this.zmanimManager.getChanukahNights(now);
                if (night) {
                    items.push(
                        ListItemViewModel.action(
                            t('Chanuka' + night.jewishCalendar.getDayOfChanukah()),
                            formatTimeRange(current.start, current.end),
                            this.openCommand,
                            openText(PrayerNames.HannukahCandles),
                        ),
                    );
                }
            }
        }

        // On the nights it may be said (issue #68). Women customarily don't say it, so it isn't offered to them.
        const kiddushLevanah =
            this.settingsManager.get('gender') === Gender.Female ? undefined : await this.zmanimManager.getKiddushLevanah(now);
        if (kiddushLevanah) {
            items.push(
                ListItemViewModel.action(
                    kiddushLevanahTitle(nusach),
                    tf('KiddushLevanahUntil', `${formatDayName(kiddushLevanah.end)} ${formatTime(kiddushLevanah.end)}`),
                    this.openCommand,
                    openText(PrayerNames.KiddushLevanah),
                ),
            );
        }

        if (isArvit) {
            // The Xamarin app passed the title as the text name here, so this row opened nothing.
            items.push(ListItemViewModel.action(t('BedtimeShmaTitle'), undefined, this.openCommand, openText(PrayerNames.BedtimeShma)));
        }

        if (this.isTravelling) {
            items.push(
                ListItemViewModel.action(
                    t('TfilatHaderechTitle'),
                    t('TravellingSubtitle'),
                    this.openCommand,
                    openText(PrayerNames.TfilatHaDerech),
                ),
            );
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

        const alot = await this.zmanimManager.getAlot();
        if (alot) {
            items.push(ListItemViewModel.info(t('Alot'), formatTime(alot)));
        }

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

        items.push(...createShabbatItems(await this.zmanimManager.getShabbatTimes(now)));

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

    /** The warning that the time for Shma is about to end. */
    get shmaNotice(): string | undefined {
        return this.shmaReminder.notice;
    }

    private dismissShmaNotice(): void {
        this.shmaReminder.dismiss();
    }

    private open(target: OpenTarget): void {
        goToTarget(target, this.routesManager, this.telemetry, 'Opened prayer', 'prayer');
    }
}
