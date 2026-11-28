/**
 * Calendar rules for the prayers, ported from `HebDateHelper.cs` and `DayJewishInfoExtensions.cs`.
 * The C# code read `Settings.IsInIsrael` and `DateTime.Now` directly; here the calendar's own Israel flag and an
 * explicit `now` are used instead.
 */
import { HebrewDateFormatter, JewishCalendar, YomiCalculator } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import {
    cloneCalendar,
    forwardOneDay,
    legacyIsCholHamoed,
    legacyIsErevYomTov,
    legacyYomTovIndex,
    withDiasporaScheme,
} from './calendar';

const hebrewFormatter = new HebrewDateFormatter();
hebrewFormatter.setHebrewFormat(true);

/** Holidays with no Tachanun or Lamnatzeach (checked with the diaspora scheme, so Isru Chag is included). */
const NO_TACHANUN_HOLIDAYS: ReadonlySet<number> = new Set([
    JewishCalendar.SUCCOS,
    JewishCalendar.CHOL_HAMOED_SUCCOS,
    JewishCalendar.HOSHANA_RABBA,
    JewishCalendar.SIMCHAS_TORAH, // Isru Chag in Israel
    JewishCalendar.CHANUKAH,
    JewishCalendar.TU_BESHVAT,
    JewishCalendar.PURIM,
    JewishCalendar.SHUSHAN_PURIM,
    JewishCalendar.PURIM_KATAN,
    JewishCalendar.PESACH, // Includes Isru Chag
    JewishCalendar.CHOL_HAMOED_PESACH,
    JewishCalendar.PESACH_SHENI,
    JewishCalendar.YOM_HAATZMAUT,
    JewishCalendar.YOM_YERUSHALAYIM,
    JewishCalendar.TISHA_BEAV,
    JewishCalendar.TU_BEAV,
]);

function isNoTachanunHoliday(jc: JewishCalendar): boolean {
    return withDiasporaScheme(jc, () => NO_TACHANUN_HOLIDAYS.has(legacyYomTovIndex(jc)));
}

/** The shared core of `HebDateHelper.IsTachanunDay(jc, ...)` and `DayJewishInfo.IsTachanunDayPrivate`. */
export function isTachanunDayBase(jc: JewishCalendar, nusach: Nusach, isCheckingDayBefore: boolean): boolean {
    if (jc.isRoshChodesh()) {
        return false;
    }

    if (isNoTachanunHoliday(jc)) {
        return false;
    }

    if (jc.getDayOfOmer() === 33) {
        return false;
    }

    const month = jc.getJewishMonth();
    const day = jc.getJewishDayOfMonth();

    if (month === JewishCalendar.NISSAN) {
        return false;
    }

    if (month === JewishCalendar.SIVAN && day >= 1 && day <= 12) {
        return false;
    }

    if (month === JewishCalendar.ELUL && day >= 29) {
        // Before Rosh Hashana
        if (nusach === Nusach.EdotMizrach || nusach === Nusach.Baladi) {
            return true;
        }

        if (!isCheckingDayBefore) {
            return false;
        }
    }

    if (month === JewishCalendar.TISHREI && day >= 9) {
        // Before Yom Kippur
        if ((nusach === Nusach.Sfard || nusach === Nusach.Ashkenaz) && isCheckingDayBefore && day === 9) {
            return true;
        }

        return false;
    }

    return true;
}

/** `HebDateHelper.IsTachanunDay(Prayer, Nusach, JewishCalendar)`. */
export function isTachanunDay(prayer: Prayer, nusach: Nusach, jc: JewishCalendar): boolean {
    if (!isTachanunDayBase(jc, nusach, false)) {
        return false;
    }

    if (prayer === Prayer.Mincha) {
        if (jc.getDayOfWeek() === 6) {
            // Friday has no Tachanun in Mincha
            return false;
        }

        const tomorrow = cloneCalendar(jc);
        forwardOneDay(tomorrow);

        if (legacyYomTovIndex(tomorrow) !== JewishCalendar.PESACH_SHENI && !isTachanunDayBase(tomorrow, nusach, true)) {
            return false;
        }
    }

    return true;
}

export function isLamnatzeachDay(_nusach: Nusach, jc: JewishCalendar): boolean {
    if (jc.isRoshChodesh()) {
        return false;
    }

    if (isNoTachanunHoliday(jc)) {
        return false;
    }

    return !legacyIsErevYomTov(jc);
}

export function isMoridHatal(jc: JewishCalendar): boolean {
    const month = jc.getJewishMonth();
    const day = jc.getJewishDayOfMonth();

    if (month === JewishCalendar.NISSAN) {
        return day >= 15; // From the first day of Pesach
    }
    if (month === JewishCalendar.TISHREI) {
        return day < 22; // Until Shmini Atzeret
    }
    return month < JewishCalendar.TISHREI;
}

/**
 * Whether the summer wording "ותן ברכה" is said, that is, no request for rain yet ("ותן טל ומטר").
 * In Israel the request starts on 7 Cheshvan; outside Israel on December 5th (December 6th before a
 * Gregorian leap year), so the civil date `now` matters there.
 *
 * Ported as is. Note: outside Israel this also returns true on the first 4–5 days of January, February and March,
 * because the C# code compares only the day of the month.
 */
export function isVetenBracha(jc: JewishCalendar, now: Date = new Date()): boolean {
    const month = jc.getJewishMonth();
    const day = jc.getJewishDayOfMonth();
    const inIsrael = jc.getInIsrael();

    if (month === JewishCalendar.NISSAN) {
        return day >= 15;
    }
    if (month === JewishCalendar.CHESHVAN) {
        return inIsrael ? day < 7 : true; // ז' חשוון
    }
    if (month < JewishCalendar.CHESHVAN) {
        return true;
    }
    if (!inIsrael) {
        const civilMonth = now.getMonth() + 1;
        if (civilMonth >= 4 && civilMonth < 12) {
            return true;
        }
        const daysInFebruary = new Date(now.getFullYear(), 2, 0).getDate();
        return now.getDate() < 5 + daysInFebruary - 28;
    }
    return false;
}

export function shouldNotifyVetenTalUmatar(jc: JewishCalendar): boolean {
    if (jc.getJewishMonth() === JewishCalendar.CHESHVAN) {
        const day = jc.getJewishDayOfMonth();
        return day === 7 || (day === 8 && jc.getDayOfWeek() === 1);
    }
    return false;
}

/** True after Shabbat or a holiday (Havdala in the Amida). */
export function showAttaChonantanu(jc: JewishCalendar): boolean {
    const yesterday = cloneCalendar(jc);
    yesterday.back();
    const yomTov = legacyYomTovIndex(yesterday);
    return (
        yesterday.getDayOfWeek() === 7 ||
        yomTov === JewishCalendar.PESACH ||
        yomTov === JewishCalendar.SIMCHAS_TORAH ||
        yomTov === JewishCalendar.SHEMINI_ATZERES ||
        yomTov === JewishCalendar.SHAVUOS ||
        yomTov === JewishCalendar.ROSH_HASHANA ||
        yomTov === JewishCalendar.YOM_KIPPUR
    );
}

export function isAfterYomKippur(jc: JewishCalendar): boolean {
    const yesterday = cloneCalendar(jc);
    yesterday.back();
    return legacyYomTovIndex(yesterday) === JewishCalendar.YOM_KIPPUR;
}

export function hasMusafToday(jc: JewishCalendar): boolean {
    return jc.isRoshChodesh() || legacyIsCholHamoed(jc) || legacyYomTovIndex(jc) === JewishCalendar.HOSHANA_RABBA;
}

export function isTfillinTime(jc: JewishCalendar): boolean {
    return !legacyIsCholHamoed(jc) && legacyYomTovIndex(jc) !== JewishCalendar.HOSHANA_RABBA;
}

export function isRoshHodeshLammed(jc: JewishCalendar): boolean {
    return jc.getJewishDayOfMonth() === 30;
}

export function isIbburTime(jc: JewishCalendar): boolean {
    const month = jc.getJewishMonth();
    return jc.isJewishLeapYear() && month >= JewishCalendar.TISHREI && month <= JewishCalendar.ADAR_II;
}

export function isAseretYameyTshuva(jc: JewishCalendar): boolean {
    const day = jc.getJewishDayOfMonth();
    return day >= 3 && day <= 10 && jc.getJewishMonth() === JewishCalendar.TISHREI;
}

/** This week's Parasha in Hebrew (the coming Shabbat's when called on a weekday). Empty when there is none. */
export function getParasha(jc: JewishCalendar): string {
    let shabbat = jc;
    if (jc.getDayOfWeek() < 7) {
        shabbat = cloneCalendar(jc);
        do {
            forwardOneDay(shabbat);
        } while (shabbat.getDayOfWeek() < 7);
    }
    return hebrewFormatter.formatParsha(shabbat);
}

/** Today's Daf Yomi (Bavli) in Hebrew. */
export function getDafYomi(jc: JewishCalendar): string {
    return hebrewFormatter.formatDafYomiBavli(YomiCalculator.getDafYomiBavli(jc));
}

/** The Hebrew date, for example "כ״ה כסלו תשפ״ז". */
export function formatHebrewDate(jc: JewishCalendar): string {
    return hebrewFormatter.format(jc);
}

/**
 * The translation key of the day's holiday title (`CommonResources` in C#), or undefined on a regular day.
 * `includeIsruChag` uses the diaspora scheme, so in Israel the day after a holiday gets that holiday's title.
 */
export function getMoedTitleKey(jc: JewishCalendar, includeIsruChag: boolean): string | undefined {
    const c = cloneCalendar(jc);
    if (includeIsruChag) {
        c.setInIsrael(false);
    }

    switch (legacyYomTovIndex(c)) {
        case -1:
        case JewishCalendar.CHANUKAH: {
            const candle = c.getDayOfChanukah();
            if (candle !== -1) {
                return `Chanuka${candle}`;
            }
            break;
        }
        case JewishCalendar.ROSH_HASHANA:
            return 'RoshHashanaTitle';
        case JewishCalendar.FAST_OF_GEDALYAH:
            return 'GdaliahFastTitle';
        case JewishCalendar.YOM_KIPPUR:
            return 'YomKippurTitle';
        case JewishCalendar.SUCCOS:
            return 'SukkotTitle';
        case JewishCalendar.CHOL_HAMOED_SUCCOS:
            return 'SukkotHmTitle';
        case JewishCalendar.HOSHANA_RABBA:
            return 'HoshaanaRabaTitle';
        case JewishCalendar.SHEMINI_ATZERES:
            return 'ShminiAtzeretTitle';
        case JewishCalendar.SIMCHAS_TORAH:
            return 'SukkotDTitle';
        case JewishCalendar.TENTH_OF_TEVES:
            return 'Tevet10thTitle';
        case JewishCalendar.TU_BESHVAT:
            return 'Shvat15thTitle';
        case JewishCalendar.FAST_OF_ESTHER:
            return 'TeanitEstherTitle';
        case JewishCalendar.PURIM:
            return 'PurimTitle';
        case JewishCalendar.SHUSHAN_PURIM:
            return 'ShushanPurimTitle';
        case JewishCalendar.CHOL_HAMOED_PESACH:
            return 'PesachHmTitle';
        case JewishCalendar.PESACH:
            return c.getJewishDayOfMonth() === 21 ? 'PesachDTitle' : 'PesachTitle';
        case JewishCalendar.YOM_HAZIKARON:
            return 'YomHazikaronTitle';
        case JewishCalendar.YOM_HAATZMAUT:
            return 'YomHaazmautTitle';
        case JewishCalendar.PESACH_SHENI:
            return 'Pesach2Title';
        case JewishCalendar.YOM_YERUSHALAYIM:
            return 'YomYerushalaiymTitle';
        case JewishCalendar.SHAVUOS:
            return c.getJewishDayOfMonth() === 7 ? 'ShavuotDTitle' : 'ShavuotTitle';
        case JewishCalendar.SEVENTEEN_OF_TAMMUZ:
            return 'Tamuz17thTitle';
        case JewishCalendar.TISHA_BEAV:
            return 'Av9thTitle';
        case JewishCalendar.TU_BEAV:
            return 'Av15thTitle';
        case JewishCalendar.PURIM_KATAN:
            return 'PurimKatanTitle';
        default:
            break;
    }

    if (c.getDayOfOmer() === 33) {
        return 'LagBaomerTitle';
    }

    return undefined;
}

/** The translation key of a nusach's name (`HebDateHelper.GatNusachTitle`). */
export function getNusachTitleKey(nusach: Nusach): string {
    switch (nusach) {
        case Nusach.Ashkenaz:
            return 'NusachAshkenazTitle';
        case Nusach.Sfard:
            return 'NusachSfardTitle';
        case Nusach.EdotMizrach:
            return 'NusachEdotMizrachTitle';
        case Nusach.Baladi:
            return 'NusachBaladiTitle';
        default:
            return 'UnknownNusach';
    }
}
