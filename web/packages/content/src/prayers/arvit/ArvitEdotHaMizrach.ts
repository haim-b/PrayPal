import { Nusach, Prayer } from '@praypal/contracts';
import { ParagraphModel, SpanModel } from '../models';
import { ShmoneEsreBase, ShmoneEsreEdotHamizrach } from '../shmone-esre';
import type { EdotHaMizrachPrayerTextProvider } from '../texts/text-providers.generated';
import { ArvitBase, ArvitKinnot } from './ArvitBase';

export class ArvitEdotHaMizrach extends ArvitBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    /** Issue #38: Kinnot before Arvit, and after the Amida up to their Kaddish; Eicha after למי אבכה (#57). */
    protected kinnotSets(): ArvitKinnot {
        return {
            beforeArvit: 'EdotMizrachBeforeArvit',
            afterAmida: 'EdotMizrachNight',
            eicha: { at: 'afterAmida', afterFirstSection: true },
        };
    }

    /** The nusach's own texts, where they differ from the common ones (Baladi has its own). */
    protected get nusachTexts(): EdotHaMizrachPrayerTextProvider {
        return this.ctx.edot;
    }

    protected addVersesBeforeArvit(): void {
        if (this.dayInfo.jewishCalendar.isRoshChodesh()) {
            this.addSpan(this.A.BarchiNafshiTitle, this.P('Psalm104'));
        }

        this.addSpanParagraphs(this.A.VersesBeforeArvitTitle, [
            new ParagraphModel(this.nusachTexts.LeshemYichudArvit),
            new ParagraphModel(this.T.VersesBeforeArvit),
            this.H.getHalfKadish(this.dayInfo),
        ]);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreEdotHamizrach(this.ctx, Prayer.Arvit);
    }

    protected addEnding(): void {
        // Edot HaMizrach: Barchu, Aleinu Leshabeach; with the Omer: Aleinu Leshabeach, Barchu, Sfirat HaOmer.
        this.addAleinuLeshabeach();

        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }
    }

    protected addAleinuLeshabeach(): void {
        if (this.dayInfo.dayOfOmer === -1) {
            this.addSpan(this.A.AleinuLeshabeachTitle, this.T.Barchu, this.T.AleinuLeshabeach);
        } else {
            this.addSpan(this.A.AleinuLeshabeachTitle, this.T.AleinuLeshabeach);
        }
    }

    protected addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void {
        sfiratHaOmer.add(this.T.Barchu, this.nusachTexts.PreSfiratHaOmer1);
    }
}
