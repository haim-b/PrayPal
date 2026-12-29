import { JewishCalendar } from 'kosher-zmanim';
import { Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { ShmoneEsreBase } from './ShmoneEsreBase';

export class ShmoneEsreSfard extends ShmoneEsreBase {
    protected addOpening(): void {
        if (this.prayer === Prayer.Mincha || this.prayer === Prayer.Mussaf) {
            this.addText(this.T.KiShemHashem);
        }

        super.addOpening();
    }

    protected addPart16(): void {
        const env = this.ctx.env;

        if (env.showVeanenu || this.isMinchaInTeanit) {
            this.addText(this.T.SE16);

            if (this.isMinchaInTeanit) {
                this.addSilentOnly(() => this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle));
            }

            if (env.showVeanenu) {
                // Add Va'Anenu:
                this.addText(this.T.VaAnenu, this.A.VeAnenuTitle);
            }

            this.addText(this.T.SE16B);
        } else {
            this.addText(this.T.SE16 + ' ' + this.T.SE16B);
        }
    }

    protected addPart3Musaf(): void {
        // TODO (from C#): In Hoshaana Raba put Kdushat Keter of Shabbat.
        this.addPart('repetition', () => this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true));

        this.addSilentOnly(() => this.addStringFormat(this.T.SE03, this.T.SE03Hael, false, false, this.A.InTfilatYachidTitle));
    }

    protected addMussafHolidayPart(): void {
        let holidayPsukim: string | null = null;
        const jc = this.dayInfo.jewishCalendar;
        const inIsrael = jc.getInIsrael();

        if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            holidayPsukim = this.T.MussafPesachPsukim1;
        } else if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || this.dayInfo.yomTov === JewishCalendar.HOSHANA_RABBA) {
            switch (jc.getJewishDayOfMonth()) {
                case 16:
                    holidayPsukim = this.T.MussafSukkotPsukim1;
                    break;
                case 17:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim2 : this.T.MussafSukkotPsukim1;
                    break;
                case 18:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim3 : this.T.MussafSukkotPsukim2;
                    break;
                case 19:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim4 : this.T.MussafSukkotPsukim3;
                    break;
                case 20:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim5 : this.T.MussafSukkotPsukim4;
                    break;
                case 21:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim6 : this.T.MussafSukkotPsukim5;
                    break;
                default:
                    break;
            }
        }

        if (holidayPsukim !== null) {
            this.addText(holidayPsukim);
        }

        super.addMussafHolidayPart();
    }
}
