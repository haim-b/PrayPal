import { Nusach, Prayer } from '@praypal/contracts';
import { SpanModel } from '../models';
import { shouldSayLeDavid } from '../PrayersHelper';
import { ShmoneEsreAshkenaz, ShmoneEsreBase } from '../shmone-esre';
import { ArvitSfard } from './ArvitSfard';

export class ArvitAshkenaz extends ArvitSfard {
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz];

    protected getTitle(): string {
        return this.C.MaarivTitle;
    }

    protected addVersesBeforeArvit(): void {
        // Nusach Ashkenaz has no verses before Arvit:
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreAshkenaz(this.ctx, Prayer.Arvit);
    }

    protected addPsalm121(): void {}

    protected addEnding(): void {
        // Nusach Ashkenaz ending: Sfirat HaOmer (if relevant), Aleinu Leshabeach, Kadish yatom, Barchu, LeDavid (if relevant).
        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }

        this.addAleinuLeshabeach();

        if (shouldSayLeDavid(this.dayInfo)) {
            const ledavid = this.H.getPsalm(27);

            ledavid.addRange(this.H.getKadishYatom(this.dayInfo, true));

            this.items.push(ledavid);
        }
    }

    protected addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void {
        sfiratHaOmer.add(this.T.PreSfiratHaHomer);
    }

    protected addAleinuLeshabeach(): void {
        const aleinu = new SpanModel(this.A.AleinuLeshabeachTitle);

        aleinu.add(this.T.AleinuLeshabeach);

        aleinu.addRange(this.H.getKadishYatom(this.dayInfo, true));

        aleinu.add(this.T.Barchu);

        this.items.push(aleinu);
    }
}
