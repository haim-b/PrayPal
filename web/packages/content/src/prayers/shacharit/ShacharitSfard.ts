import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { ParagraphModel, SpanModel } from '../models';
import { ShmoneEsreBase, ShmoneEsreSfard } from '../shmone-esre';
import { HallelMode, ShacharitBase, ShacharitKinnot, slichotFast } from './ShacharitBase';

export class ShacharitSfard extends ShacharitBase {
    /** Slichot on the fasts that have them (issue #39); Ashkenaz too, which Wikisource gives the same text. */
    protected shouldShowSlichot(): boolean {
        const fast = slichotFast(this.dayInfo.yomTov);
        return !!fast && !!this.ctx.slichotText(fast);
    }

    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard];

    /** Issue #38: the Ashkenaz (Polin) Kinnot, which serve Sfard too; Ashkenaz inherits this. */
    protected kinnotSets(): ShacharitKinnot {
        return { afterTorah: 'AshkenazDay' };
    }

    protected getShmoneEsre(prayer: Prayer): ShmoneEsreBase {
        return new ShmoneEsreSfard(this.ctx, prayer);
    }

    protected shouldAddAvinuMalkenu(): boolean {
        if (super.shouldAddAvinuMalkenu()) {
            return true;
        } else if (this.dayInfo.teanit && this.dayInfo.yomTov !== JewishCalendar.TISHA_BEAV) {
            return true;
        }

        return false;
    }

    protected addAvinuMalkenu(): void {
        const T = this.T;
        const avinuMalkenu = new SpanModel(this.A.AvinuMalkenuTitle);

        avinuMalkenu.add(T.AvinuMalkenu1);

        if (this.dayInfo.aseretYameyTshuva) {
            avinuMalkenu.add(T.AvinuMalkenu2AYT);
        } else {
            avinuMalkenu.add(T.AvinuMalkenu2Teanit);
        }

        avinuMalkenu.add(T.AvinuMalkenu3);
        avinuMalkenu.add(T.AvinuMalkenu4);

        this.items.push(avinuMalkenu);
    }

    protected getNefilatApayimTitle(): string | null {
        return this.A.NefilatAppayimTitle;
    }

    protected shouldAddHallelBlessing(_hallelMode: HallelMode): boolean {
        return true;
    }

    protected shouldAddHallelEnding(_hallelMode: HallelMode): boolean {
        return true;
    }

    protected addMondayThursdayText(tachanun: SpanModel): void {
        const T = this.T;
        tachanun.add(T.TachanunBH1, T.TachanunBH2, T.TachanunBH3, T.TachanunBH4, T.TachanunBH5, T.TachanunBH6, T.TachanunBH7, T.TachanunBH8);
    }

    protected addTachanunEnding(tachanun: SpanModel): void {
        tachanun.add(this.T.TachanunEnding);
    }

    protected addAronKodeshOpeningText(span: SpanModel): void {
        span.add(this.T.VeyehiBinsoa);
        span.add(this.T.BrichShmeh);
    }

    protected addTextBeforeTorahReading(span: SpanModel): void {
        span.add(this.T.Vatigaleh);
    }

    protected addTextAfterTorahReading(span: SpanModel): void {
        span.add(new ParagraphModel(this.A.HagbahaVeglilahTitle, this.T.VezotHatorah));

        if (this.saysTachanun()) {
            span.add(this.T.YehiRatzonAfterTorah);
        }
    }

    protected addTorahReadingEnding(): SpanModel {
        const span = new SpanModel(this.A.TorahBookReplacingTitle, this.T.TorahBookReplacing1, this.P('Psalm24'), this.T.TorahBookReplacing2);
        this.items.push(span);
        return span;
    }

    protected addDayVerseExtras(dayVerse: SpanModel): void {
        const H = this.H;
        const dayInfo = this.dayInfo;

        if (dayInfo.jewishCalendar.isRoshChodesh()) {
            dayVerse.addRange(H.getKadishYatom(dayInfo, true));
            dayVerse.add(new ParagraphModel(this.A.BarchiNafshiTitle, this.P('Psalm104')));
        }

        dayVerse.addRange(H.getKadishYatom(dayInfo, true));

        const yomTov = dayInfo.yomTov;

        if (yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTov === JewishCalendar.HOSHANA_RABBA) {
            dayVerse.add(this.P('Psalm27'));
            dayVerse.addRange(H.getKadishYatom(dayInfo, true));
        }

        const mourning = new ParagraphModel(this.A.InMourningHouseTitle, dayInfo.isTachanunDay(Nusach.Sfard) ? this.P('Psalm49') : this.P('Psalm16'));
        mourning.isCollapsible = true;
        mourning.isExpanded = this.isInMourningHouse;
        dayVerse.add(mourning);
    }
}
