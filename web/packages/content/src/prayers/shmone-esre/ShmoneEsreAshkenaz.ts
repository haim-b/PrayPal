import { Prayer } from '@praypal/contracts';
import { RunModel } from '../models';
import { createParagraphForStringFormatArgs } from '../PrayersHelper';
import { ShmoneEsreSfard } from './ShmoneEsreSfard';

export class ShmoneEsreAshkenaz extends ShmoneEsreSfard {
    protected addPart3(): void {
        const aseretYameyTshuva = this.dayInfo.aseretYameyTshuva;

        if (this.prayer !== Prayer.Arvit) {
            this.addPart('repetition', () =>
                this.addStringFormat(this.T.Kdusha, aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael, aseretYameyTshuva, false, this.A.KdushaTitle, true),
            );
            this.addSilentOnly(() =>
                this.addStringFormat(this.T.SE03, aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael, aseretYameyTshuva, false, this.A.InTfilatYachidTitle),
            );
        } else {
            this.addStringFormat(this.T.SE03, aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael, aseretYameyTshuva);
        }
    }

    protected addPart19(): void {
        if (!this.dayInfo.teanit && (this.prayer === Prayer.Mincha || this.prayer === Prayer.Arvit)) {
            this.addParagraph(
                createParagraphForStringFormatArgs(
                    this.ctx.ashkenaz.SE19ShalomRav,
                    this.dayInfo.aseretYameyTshuva ? new RunModel(this.T.SE19AYT, false, true) : null,
                )!,
            );
        } else {
            super.addPart19();
        }
    }
}
