import { Nusach } from '@praypal/contracts';
import { BirkatHamazonBase } from './BirkatHamazonBase';

/** From the Tiklal (issue #22; see `tools/baladi-from-yadmeir.ts`). */
export class BirkatHamazonBaladi extends BirkatHamazonBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** Psalms 23 and 67, collapsed, then the verses before the zimmun. */
    protected addOpening(): void {
        for (const num of [23, 67]) {
            const psalm = this.H.getPsalm(num);
            const paragraph = psalm.paragraphs[0];
            paragraph.title = psalm.title;
            paragraph.isCollapsible = true;
            this.addParagraph(paragraph);
        }
        this.addText(this.ctx.baladi.BeforeBirkatHamazon);
    }

    /** The guest's הרחמן. */
    protected addPart2(): void {
        this.addText(this.T.BirkatHamazon_P8, this.A.BirkatHaoreach, true);
    }

    /** The Tiklal has no הרחמן for Rosh Chodesh or Sukkot. */
    protected addDayHarachaman(): void {}
}
