import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, PurimDays } from '@praypal/contracts';
import { civilDayOfWeek, cloneCalendar, forwardOneDay, legacyYomTovIndex } from './calendar';
import { isAseretYameyTshuva, isIbburTime, isTachanunDayBase, isVetenBracha, isMoridHatal, showAttaChonantanu } from './day-rules';

/** The Jewish-calendar facts about one day that the prayers depend on (port of `DayJewishInfo.cs`). */
export class DayJewishInfo {
    private tachanunDay: boolean | undefined;

    constructor(
        readonly jewishCalendar: JewishCalendar,
        readonly purimDays = PurimDays.Fourteenth,
    ) {}

    /** The same day in a town that celebrates Purim on the given days. */
    withPurimDays(purimDays: PurimDays): DayJewishInfo {
        return purimDays === this.purimDays ? this : new DayJewishInfo(this.jewishCalendar, purimDays);
    }

    /** Whether Purim is celebrated today where the user is (issue #71), so Al HaNissim is said. */
    get isPurim(): boolean {
        const yomTov = this.yomTov;
        return (
            (yomTov === JewishCalendar.PURIM && this.purimDays !== PurimDays.Fifteenth) ||
            (yomTov === JewishCalendar.SHUSHAN_PURIM && this.purimDays !== PurimDays.Fourteenth)
        );
    }

    /** Whether the Torah is read for Purim. Where Purim is on both days out of doubt, that's only on the 14th. */
    get hasPurimReading(): boolean {
        return this.isPurim && (this.purimDays !== PurimDays.Both || this.yomTov === JewishCalendar.PURIM);
    }

    /** Sunday, the 16th of Adar, when a walled town's Purim was on Shabbat and its meal is today (Purim Meshulash). */
    get isPurimMeshulashSunday(): boolean {
        if (this.purimDays !== PurimDays.Fifteenth || this.dayOfWeek !== 0) {
            return false;
        }
        const yesterday = cloneCalendar(this.jewishCalendar);
        yesterday.back();
        return legacyYomTovIndex(yesterday) === JewishCalendar.SHUSHAN_PURIM;
    }

    get aseretYameyTshuva(): boolean {
        return isAseretYameyTshuva(this.jewishCalendar);
    }

    get teanit(): boolean {
        return this.jewishCalendar.isTaanis();
    }

    /**
     * The holiday index as the C# library returned it (see `legacyYomTovIndex`). Not cached: code that switches the
     * calendar to the diaspora scheme must see the holiday that gives. (The C# code cached the first value.)
     */
    get yomTov(): number {
        return legacyYomTovIndex(this.jewishCalendar);
    }

    /** Tisha B'Av, or the fast postponed to Sunday. */
    get isTishaBeav(): boolean {
        return this.yomTov === JewishCalendar.TISHA_BEAV;
    }

    get isCholHamoed(): boolean {
        const yomTov = this.yomTov;
        return (
            yomTov === JewishCalendar.SUCCOS ||
            yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS ||
            yomTov === JewishCalendar.HOSHANA_RABBA ||
            yomTov === JewishCalendar.PESACH ||
            yomTov === JewishCalendar.CHOL_HAMOED_PESACH
        );
    }

    get isIbburTime(): boolean {
        return isIbburTime(this.jewishCalendar);
    }

    get dayOfOmer(): number {
        return this.jewishCalendar.getDayOfOmer();
    }

    /** 0 = Sunday ... 6 = Saturday. */
    get dayOfWeek(): number {
        return civilDayOfWeek(this.jewishCalendar);
    }

    get isMoridHatal(): boolean {
        return isMoridHatal(this.jewishCalendar);
    }

    isVetenBracha(now: Date = new Date()): boolean {
        return isVetenBracha(this.jewishCalendar, now);
    }

    get showAttaChonantanu(): boolean {
        return showAttaChonantanu(this.jewishCalendar);
    }

    /**
     * Whether Tachanun is said.
     *
     * Ported as is: like the C# code, the first answer is cached and returned for every later call,
     * whatever `nusach` and `checkingForMincha` are. Each prayer document creates its own instance.
     */
    isTachanunDay(nusach: Nusach, checkingForMincha = false): boolean {
        if (this.tachanunDay === undefined) {
            this.tachanunDay = this.computeTachanunDay(nusach, checkingForMincha);
        }
        return this.tachanunDay;
    }

    private computeTachanunDay(nusach: Nusach, checkingForMincha: boolean): boolean {
        const jc = this.jewishCalendar;

        if (this.isPurimMeshulashSunday || !isTachanunDayBase(jc, nusach, false)) {
            return false;
        }

        if (checkingForMincha) {
            if (jc.getDayOfWeek() === 6) {
                // Friday has no Tachanun in Mincha
                return false;
            }

            if (legacyYomTovIndex(jc) === JewishCalendar.FAST_OF_ESTHER && jc.getJewishDayOfMonth() !== 11) {
                // No Tachanun on the Fast of Esther, unless it was moved earlier to the 11th
                return false;
            }

            const tomorrow = cloneCalendar(jc);
            forwardOneDay(tomorrow);
            const nextDay = new DayJewishInfo(tomorrow);

            if (nextDay.yomTov !== JewishCalendar.PESACH_SHENI && !isTachanunDayBase(tomorrow, nusach, true)) {
                return false;
            }
        }

        return true;
    }
}
