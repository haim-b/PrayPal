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
import { LocationManager } from '../../../managers/location/LocationManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { createOmerItem, createPrayerItems, kiddushLevanahTitle } from '../../common/day-items';
import { formatDayName, formatTime, formatTimeRange } from '../../common/format';
import { ListGroupViewModel, ListItemViewModel } from '../../common/ListItemViewModel';
import { goToTarget, openText, type OpenTarget } from '../../common/open-target';

/** How often the summary is rebuilt while it is shown, so "now" stays current. */
const REFRESH_MS = 60 * 1000;

/** How long before the end of Shma's time the summary warns about it. */
export const SHMA_WARNING_MS = 15 * 60 * 1000;

/** Whole minutes left until `endOfShma` when it is within the warning window, otherwise undefined. */
export function getShmaMinutesLeft(endOfShma: Date | undefined, now: Date): number | undefined {
    if (!endOfShma) {
        return undefined;
    }

    const left = endOfShma.getTime() - now.getTime();
    return left > 0 && left <= SHMA_WARNING_MS ? Math.ceil(left / 60000) : undefined;
}

/** The first tab: what to pray now, today's times and this week's Parasha (`SummaryPageViewModel.cs`). */
@injectable()
export class SummaryViewModel extends PaneViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable.ref groups: readonly ListGroupViewModel[] = [];
    @observable dateTitle: string | undefined = undefined;
    /** Shown when the times are for Jerusalem, because the device location is off. */
    @observable locationNotice: string | undefined = undefined;
    /** Shown when the time for Shacharit's Shma is about to pass (issue #55). */
    @observable shmaNotice: string | undefined = undefined;

    readonly dismissShmaNoticeCommand: RelayCommand;

    /** Whether the device is travelling, which adds Tfilat HaDerech (issue #53). Checked apart from the build, since a GPS fix is slow. */
    private isTravelling = false;

    readonly openCommand: RelayCommand<OpenTarget>;
    /** Rebuilds now, with a fresh location (issue #51). Resolves when the page is rebuilt; the travelling check may finish later. */
    readonly refreshCommand: RelayCommand;

    private refreshTimer: ReturnType<typeof setInterval> | undefined;
    /** The end of Shma whose warning the user dismissed, so it stays hidden until the next day's. */
    private dismissedEndOfShma: number | undefined;
    private currentEndOfShma: number | undefined;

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

        const nowItems = await this.getNowItems(jc, now);
        const nowTitles = new Set(nowItems.map((item) => item.title));
        const todayItems = (await this.getTodayItems(jc, now)).filter((item) => !nowTitles.has(item.title));
        const weekItems = await this.getWeekItems(jc, now);
        const endOfShma = (await this.zmanimManager.getShacharitInfo(now))?.endOfShma;

        runInAction(() => {
            this.locationNotice = isDeviceLocation ? undefined : t('JerusalemTimesNotice');
            this.currentEndOfShma = endOfShma?.getTime();
            const minutesLeft = getShmaMinutesLeft(endOfShma, now);
            this.shmaNotice =
                endOfShma && minutesLeft !== undefined && this.dismissedEndOfShma !== this.currentEndOfShma
                    ? tf('EndOfShmaSoonNotice', minutesLeft, formatTime(endOfShma))
                    : undefined;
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

        if (this.isTravelling) {
            items.push(
                ListItemViewModel.action(t('TfilatHaderechTitle'), undefined, this.openCommand, openText(PrayerNames.TfilatHaDerech)),
            );
        }

        items.push(
            ListItemViewModel.action(t('BirkatHamazonTitle'), undefined, this.openCommand, openText(PrayerNames.BirkatHamazon)),
        );

        return items;
    }

    private async getTodayItems(jc: JewishCalendar, now: Date): Promise<ListItemViewModel[]> {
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

        const kiddushLevanah = await this.zmanimManager.getKiddushLevanah(now);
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

    @action private dismissShmaNotice(): void {
        this.dismissedEndOfShma = this.currentEndOfShma;
        this.shmaNotice = undefined;
    }

    private open(target: OpenTarget): void {
        goToTarget(target, this.routesManager, this.telemetry, 'Opened prayer', 'prayer');
    }
}
