import { Nusach, Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { ParagraphModel, SpanModel } from '../models';
import { ShmoneEsreBase, ShmoneEsreSfard } from '../shmone-esre';
import { ArvitBase, ArvitKinnot } from './ArvitBase';

export class ArvitSfard extends ArvitBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard];

    /** Issue #38: the Ashkenaz (Polin) Kinnot, which serve Sfard too, after Eicha (#57). Ashkenaz inherits this. */
    protected kinnotSets(): ArvitKinnot {
        return { afterKaddish: 'AshkenazNight', eicha: { at: 'afterKaddish' } };
    }

    protected addVersesBeforeArvit(): void {
        // Nusach sfard don't say Shir Hamaalot on Motzaey Shabbat:
        if (this.dayInfo.jewishCalendar.getDayOfWeek() !== 1) {
            this.addSpanParagraphs(this.A.VersesBeforeArvitTitle, [new ParagraphModel(this.T.VersesBeforeArvit), this.H.getHalfKadish(this.dayInfo)]);
        }
    }

    /**
     * Abroad, "ברוך ה' לעולם" follows the blessings after Shma, in Sfard and Ashkenaz alike. (The Xamarin app left it out
     * of Ashkenaz, issue #47.)
     */
    protected getShmaAndBlessings(): string[] {
        const texts = super.getShmaAndBlessings();

        if (!this.ctx.env.isInIsrael) {
            texts.push(this.T.InArvitInChul);
        }

        return texts;
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreSfard(this.ctx, Prayer.Arvit);
    }

    protected addEnding(): void {
        // Nusach Sfard ending: Barchu, Sfirat HaOmer (if relevant), Aleinu Leshabeach.
        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }

        this.addAleinuLeshabeach();
    }

    protected addAleinuLeshabeach(): void {
        const aleinu = new SpanModel(this.A.AleinuLeshabeachTitle);

        if (this.dayInfo.dayOfOmer === -1) {
            aleinu.add(this.T.Barchu);
        }

        aleinu.add(this.T.AleinuLeshabeach);

        this.items.push(aleinu);
    }

    protected addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void {
        sfiratHaOmer.add(this.T.Barchu);
        sfiratHaOmer.add(this.T.PreSfiratHaHomer);
    }

    protected addTextAfterSforatHaOmer(sfiratHaOmer: SpanModel): void {
        const T = this.T;
        const omer = this.dayInfo.dayOfOmer;
        const dayKabbalahDetail1 = T.SfiratHaOmerDaysKabbalah1.split('|')[(omer - 1) % 7];
        const dayKabbalahDetail2 = T.SfiratHaOmerDaysKabbalah2.split('|')[Math.trunc((omer - 1) / 7)];
        sfiratHaOmer.add(csFormat(T.AfterSfiratHaOmer2_F0, dayKabbalahDetail1, dayKabbalahDetail2));
    }
}
