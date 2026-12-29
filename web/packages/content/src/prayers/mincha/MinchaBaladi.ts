import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { instruction } from '../instructions';
import { ParagraphModel, SpanModel } from '../models';
import { ShmoneEsreBaladi, ShmoneEsreBase } from '../shmone-esre';
import { MinchaBase } from './MinchaBase';

export class MinchaBaladi extends MinchaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    protected addOpening(): void {
        const E = this.ctx.edot;
        const B = this.ctx.baladi;

        // Parashat HaAkedah:
        this.addSpan(
            this.A.VersesBeforeMinchaTitle,
            B.PreMincha1,
            E.PreShacharit3,
            E.ParashatHaakedah,
            csFormat(B.PreMincha2, this.dayInfo.isCholHamoed ? '' : B.PreMincha2Reg),
        );

        this.items.push(this.H.getPsalm(84));

        this.addSpan(this.A.KtoretHasamimTitle, E.KtoretHasamim1, B.PreMincha3, B.KtoretHasamim2, this.T.PitumHaktoret1, B.PreMincha4);
    }

    protected getAshreyTitle(): string {
        return this.A.VeHuRachumTitle;
    }

    protected addTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.TorahBookWalking);
        span.add(this.ctx.baladi.BeforeTorahReading);
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }

    protected addTorahBookReplacing(span: SpanModel): void {
        span.add(this.T.TorahBookReplacing1);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, Prayer.Mincha);
    }

    protected addAvinuMalkenu(): void {
        this.addSpan(this.A.AvinuMalkenuTitle, this.T.AvinuMalkenu1);
    }

    protected addViduyAnd13Midot(_tachanun: SpanModel): void {
        // Baladi doesn't say this
    }

    protected addAleinuLeshabeach(): void {
        const afterMincha = new SpanModel(this.A.VersesAfterMinchaTitle);

        this.items.push(afterMincha);

        afterMincha.add(this.P('Psalm141'), this.P('Psalm142'));

        if (this.dayInfo.teanit) {
            afterMincha.add(this.P('Psalm102'));
        }

        const mourning = new ParagraphModel(this.A.InMourningHouseTitle, this.P('Psalm49'));
        mourning.isCollapsible = true;
        mourning.isExpanded = this.isInMourningHouse;
        afterMincha.add(mourning);

        if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            this.items.push(this.H.getPsalm(107));
        } else if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || this.dayInfo.yomTov === JewishCalendar.HOSHANA_RABBA) {
            this.items.push(this.H.getPsalm(42));
            this.items.push(this.H.getPsalm(43));
        }

        this.addSpanParagraphs(this.A.KadishDerabananTitle, [
            new ParagraphModel(instruction(this.A.IfNoImmediateArvit_C)),
            new ParagraphModel(this.ctx.baladi.RabbiHananya),
            ...this.H.getKadishDerabanan(this.dayInfo, false),
        ]);
    }
}
