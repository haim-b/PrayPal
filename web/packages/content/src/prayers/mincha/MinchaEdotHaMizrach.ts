import { Nusach, Prayer } from '@praypal/contracts';
import { ParagraphModel, SpanModel } from '../models';
import { ShmoneEsreBase, ShmoneEsreEdotHamizrach } from '../shmone-esre';
import { MinchaBase } from './MinchaBase';

export class MinchaEdotHaMizrach extends MinchaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected addOpening(): void {
        const E = this.ctx.edot;
        this.addSpan(this.A.VersesBeforeMinchaTitle, E.LeshemYichudMincha);

        this.items.push(this.H.getPsalm(84));

        this.addSpan(this.A.KtoretHasamimTitle, E.KtoretHasamim1, E.KtoretHasamim2, this.T.PitumHaktoret1, this.T.PitumHaktoret2);
    }

    protected *getAshrey(): Iterable<ParagraphModel> {
        yield new ParagraphModel(this.T.Ashrey);

        yield new ParagraphModel(this.ctx.edot.AfterAshreyOfMincha);
    }

    protected addTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.Gadlu);
        span.add(this.T.TorahBookWalking);
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }

    protected addTorahBookReplacing(span: SpanModel): void {
        span.add(this.T.TorahBookReplacing1);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreEdotHamizrach(this.ctx, Prayer.Mincha);
    }

    protected addAvinuMalkenu(): void {
        this.addSpan(this.A.AvinuMalkenuTitle, this.T.AvinuMalkenu1, this.T.AvinuMalkenu3, this.T.AvinuMalkenu4);
    }

    protected addTachanun(): boolean {
        const tachanunAdded = super.addTachanun();

        if (!tachanunAdded) {
            this.addSpan(this.A.AfterHazarahTitle, this.ctx.edot.NoTachanunText);
        }

        return tachanunAdded;
    }

    protected addAleinuLeshabeach(): void {
        // למנצח
        this.items.push(this.H.getPsalm(67));

        this.addKadishYatom();

        // On Friday. (The C# code checked the device clock's day instead of the prayer's day.)
        if (this.dayInfo.jewishCalendar.getDayOfWeek() === 6) {
            this.items.push(this.H.getPsalm(93));
        }

        if (this.dayInfo.teanit) {
            this.items.push(this.H.getPsalm(102));
        }

        super.addAleinuLeshabeach();
    }
}
