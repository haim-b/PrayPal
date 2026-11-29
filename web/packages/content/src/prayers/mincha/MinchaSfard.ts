import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { ParagraphModel, SpanModel } from '../models';
import { shouldSayLeDavid } from '../PrayersHelper';
import { ShmoneEsreBase, ShmoneEsreSfard } from '../shmone-esre';
import { MinchaBase } from './MinchaBase';

export class MinchaSfard extends MinchaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard];

    protected addTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.VeyehiBinsoa);
        span.add(this.T.BrichShmeh);
        span.add(this.T.Gadlu);
        span.add(this.T.TorahBookWalking);
    }

    protected addAfterTorahReading(span: SpanModel): void {
        super.addAfterTorahReading(span);

        span.add(new ParagraphModel(this.A.HagbahaVeglilahTitle, this.T.VezotHatorah));
    }

    protected addTorahBookReplacing(span: SpanModel): void {
        span.add(this.T.TorahBookReplacing1, this.P('Psalm24'), this.T.TorahBookReplacing2);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreSfard(this.ctx, Prayer.Mincha);
    }

    protected shouldAddAvinuMalkenu(): boolean {
        return super.shouldAddAvinuMalkenu() || (this.dayInfo.teanit && this.dayInfo.yomTov !== JewishCalendar.TISHA_BEAV && !this.isRealTeanitEsther());
    }

    private isRealTeanitEsther(): boolean {
        const jc = this.dayInfo.jewishCalendar;
        return jc.getJewishDayOfMonth() === 13 && jc.getJewishMonth() === (jc.isJewishLeapYear() ? JewishCalendar.ADAR_II : JewishCalendar.ADAR);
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

    protected addAleinuLeshabeach(): void {
        const lastSpan = this.items[this.items.length - 1];

        // למנצח collapsed
        const psalm67 = this.H.getPsalm(67);
        const p = new ParagraphModel(this.A.InPrayerWithEdotHaMizrach, psalm67.paragraphs[0].content);
        p.subTitle = psalm67.title;
        p.isCollapsible = true;
        lastSpan.add(p);

        super.addAleinuLeshabeach();

        this.addKadishYatom();

        this.addLeDavid();
    }

    protected addLeDavid(): void {
        if (shouldSayLeDavid(this.dayInfo)) {
            const ledavid = this.H.getPsalm(27);
            this.items.push(ledavid);

            this.addKadishYatom();
        }
    }
}
