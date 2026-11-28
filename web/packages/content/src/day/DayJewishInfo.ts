import { JewishCalendar } from 'kosher-zmanim';
import { Nusach } from '@praypal/contracts';
import { civilDayOfWeek, cloneCalendar, forwardOneDay, legacyYomTovIndex } from './calendar';
import { isAseretYameyTshuva, isIbburTime, isTachanunDayBase, isVetenBracha, isMoridHatal, showAttaChonantanu } from './day-rules';

/** The Jewish-calendar facts about one day that the prayers depend on (port of `DayJewishInfo.cs`). */
export class DayJewishInfo {
    private tachanunDay: boolean | undefined;

    constructor(readonly jewishCalendar: JewishCalendar) {}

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

        if (!isTachanunDayBase(jc, nusach, false)) {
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
