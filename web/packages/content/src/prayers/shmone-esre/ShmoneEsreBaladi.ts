import { Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { ShmoneEsreBase } from './ShmoneEsreBase';

export class ShmoneEsreBaladi extends ShmoneEsreBase {
    protected addPart3(): void {
        // The Baladi blessing is a format for האל or המלך.
        const aseretYameyTshuva = this.dayInfo.aseretYameyTshuva;
        const word = aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael;

        if (this.prayer === Prayer.Arvit) {
            // (Never ran in the Xamarin app, which had no Baladi Arvit.)
            this.addStringFormat(this.T.SE03, word, aseretYameyTshuva);
        } else {
            this.addText(this.T.Kdusha);
            // The blessing inside the individual's instruction, keeping its {0} for the word. (The Xamarin app left the
            // {0} in the text.)
            this.addStringFormat(csFormat(this.A.SingleSaysInstruction_F0, csFormat(this.T.SE03, '{0}')), word, aseretYameyTshuva);
        }

        if (this.dayInfo.aseretYameyTshuva) {
            this.addText(this.ctx.baladi.KdushaAYT);
        }
    }

    protected addBirkatHaShanim(): void {
        if (this.dayInfo.isVetenBracha(this.ctx.env.now)) {
            this.addText(this.T.SE09Summer);
            this.ctx.env.showVeanenu = false;
        } else {
            this.addText(this.T.SE09Winter);
        }
    }

    protected addPart16(): void {
        if (this.isMinchaInTeanit) {
            this.addText(this.T.SE16);

            this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle);

            this.addText(this.T.SE16B);
        } else {
            this.addText(this.T.SE16 + ' ' + this.T.SE16B);
        }
    }

    get isPart9Bold(): boolean {
        return false;
    }

    protected addEnding2(): void {
        super.addEnding2();

        if (this.prayer === Prayer.Arvit) {
            this.addText(this.ctx.edot.NoTachanunText);
        }
    }

    protected addPart3Musaf(): void {
        // TODO (from C#): In Hoshaana Raba put Kdushat Keter of Shabbat.
        this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true);

        this.addStringFormat(this.T.SE03, this.T.SE03Hael);
    }
}
