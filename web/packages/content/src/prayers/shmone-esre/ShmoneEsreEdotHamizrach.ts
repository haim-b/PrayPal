import { Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { ShmoneEsreBase } from './ShmoneEsreBase';

export class ShmoneEsreEdotHamizrach extends ShmoneEsreBase {
    protected addPart16(): void {
        if (this.isMinchaInTeanit) {
            this.addText(this.T.SE16);

            this.addSilentOnly(() => this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle));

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
        this.addPart('repetition', () => this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true));

        this.addStringFormat(this.T.SE03, this.T.SE03Hael);
    }
}
