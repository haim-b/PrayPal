import type { Logger } from 'logger-interface';
import { makeObservable, observable, runInAction } from 'mobx';
import {
    formatHebrewDate,
    getDafYomi,
    getMoedTitleKey,
    getParasha,
    jewishCalendarToDate,
    type JewishCalendar,
} from '@praypal/content';
import { t, tf } from '../../../i18n';
import type { SettingsManager } from '../../../managers/settings/SettingsManager';
import type { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { createOmerItem, createPrayerItems, createShabbatItems } from '../../common/day-items';
import { formatDayName, formatShortDate, formatTime } from '../../common/format';
import { ListItemViewModel } from '../../common/ListItemViewModel';

/**
 * The times and events of one day, under the calendar (`DayTimesViewModel.cs` as the calendar configured it).
 * Not injectable: the calendar creates it.
 */
export class DayTimesViewModel {
    @observable dateTitle: string | undefined = undefined;
    @observable.ref items: readonly ListItemViewModel[] = [];
    /** Shown when the times are for Jerusalem, because the device location is off. */
    @observable locationNotice: string | undefined = undefined;

    /** Answers to older selections are dropped. */
    private requestId = 0;

    constructor(
        private readonly zmanimManager: ZmanimManager,
        private readonly settingsManager: SettingsManager,
        private readonly logger: Logger,
    ) {
        makeObservable(this);
    }

    async showDay(jc: JewishCalendar): Promise<void> {
        const requestId = ++this.requestId;

        try {
            const date = jewishCalendarToDate(jc);
            const nusach = this.settingsManager.get('nusach');
            const { isDeviceLocation } = await this.zmanimManager.getPosition();
            const items: ListItemViewModel[] = [ListItemViewModel.info(formatShortDate(date))];

            const moedKey = getMoedTitleKey(jc, false);
            if (moedKey) {
                items.push(ListItemViewModel.info(t(moedKey)));
            }

            try {
                const parasha = getParasha(jc);
                if (parasha) {
                    items.push(ListItemViewModel.info(tf('ParashaNameTitleFormat', parasha)));
                }
            } catch (error) {
                this.logger.error('Failed to calculate the Parasha.', error instanceof Error ? error : undefined);
            }

            items.push(ListItemViewModel.info(t('DafYomiTitle'), getDafYomi(jc)));

            // The Xamarin calendar showed today's prayer and sunset times for every day; these are the chosen day's.
            items.push(...createPrayerItems(await this.zmanimManager.getShacharitInfo(date), nusach));
            items.push(...createPrayerItems(await this.zmanimManager.getMinchaInfo(date), nusach));
            items.push(...createPrayerItems(await this.zmanimManager.getArvitInfo(date), nusach));

            const alot = await this.zmanimManager.getAlot(date);
            if (alot) {
                items.push(ListItemViewModel.info(t('Alot'), formatTime(alot)));
            }

            const sunset = await this.zmanimManager.getSunset(date);
            if (sunset) {
                items.push(ListItemViewModel.info(t('Sunset'), formatTime(sunset)));
            }

            // At midday, so Sunday has the coming Shabbat even where the last one ends after midnight.
            const midday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
            items.push(...createShabbatItems(await this.zmanimManager.getShabbatTimes(midday)));

            const omer = createOmerItem(jc);
            if (omer) {
                items.push(omer);
            }

            if (requestId !== this.requestId) {
                return;
            }

            runInAction(() => {
                this.items = items;
                this.dateTitle = `${formatDayName(date)}, ${formatHebrewDate(jc)}`;
                this.locationNotice = isDeviceLocation ? undefined : t('JerusalemTimesNotice');
            });
        } catch (error) {
            this.logger.error('Failed to generate times.', error instanceof Error ? error : undefined);
        }
    }
}
