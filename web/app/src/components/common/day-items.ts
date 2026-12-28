/** Rows shared by the summary and the calendar's day times (`SummaryPageViewModel.cs`, `DayTimesViewModel.cs`). */
import type { Command } from 'mvvm-mobx';
import { Nusach, Prayer, PrayerNames, type PrayerInfo } from '@praypal/contracts';
import type { JewishCalendar, ShabbatTimes } from '@praypal/content';
import { t, tf } from '../../i18n';
import { formatTime, formatTimeRange } from './format';
import { ListItemViewModel } from './ListItemViewModel';
import { openText, type OpenTarget } from './open-target';

/** The prayer's name as the time service gave it (`PrayerInfo.PrayerName`). */
export function getPrayerTitle(prayer: Prayer, nusach: Nusach): string {
    switch (prayer) {
        case Prayer.Shacharit:
            return t('Shacharit');
        case Prayer.Mincha:
            return t('Mincha');
        case Prayer.Arvit:
            return nusach === Nusach.Ashkenaz ? t('MaarivTitle') : t('Arvit');
        default:
            return '';
    }
}

/** The text a prayer opens (`GetPrayerPageName`). */
export function getPrayerTextName(prayer: Prayer): string | undefined {
    switch (prayer) {
        case Prayer.Shacharit:
            return PrayerNames.Shacharit;
        case Prayer.Mincha:
            return PrayerNames.Mincha;
        case Prayer.Arvit:
            return PrayerNames.Arvit;
        default:
            return undefined;
    }
}

/** The prayer's row with its time, opening the prayer when `openCommand` is given, and the end of Shma after Shacharit. */
export function createPrayerItems(
    info: PrayerInfo | undefined,
    nusach: Nusach,
    openCommand?: Command<OpenTarget>,
): ListItemViewModel[] {
    if (!info) {
        return [];
    }

    const textName = getPrayerTextName(info.prayer);
    const title = getPrayerTitle(info.prayer, nusach);
    const time = formatTimeRange(info.start, info.end);
    const items: ListItemViewModel[] = [
        textName && openCommand
            ? ListItemViewModel.action(title, time, openCommand, openText(textName))
            : ListItemViewModel.info(title, time),
    ];

    if (info.endOfShma) {
        items.push(ListItemViewModel.info(t('EndTimeOfShma'), formatTime(info.endOfShma)));
    }

    return items;
}

/** When Shabbat starts and ends. */
export function createShabbatItems({ start, end }: ShabbatTimes): ListItemViewModel[] {
    const items: ListItemViewModel[] = [];
    if (start) {
        items.push(ListItemViewModel.info(t('KnissatShabbat'), formatTime(start)));
    }
    if (end) {
        items.push(ListItemViewModel.info(t('ShabbatEnd'), formatTime(end)));
    }
    return items;
}

/** The Omer count, if it's counted today. */
export function createOmerItem(jc: JewishCalendar): ListItemViewModel | undefined {
    const omer = jc.getDayOfOmer();

    if (omer === 1) {
        return ListItemViewModel.info(t('Omer1'));
    }
    if (omer > 1) {
        return ListItemViewModel.info(tf('OmerShort', omer));
    }
    return undefined;
}

/** Edot HaMizrach and Baladi call it Birkat HaLevanah. */
export function kiddushLevanahTitle(nusach: Nusach): string {
    return nusach === Nusach.EdotMizrach || nusach === Nusach.Baladi ? t('BirkatHalevanahTitle') : t('KiddushLevanahTitle');
}
