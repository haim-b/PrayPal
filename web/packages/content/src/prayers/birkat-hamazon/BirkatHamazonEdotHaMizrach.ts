import { Nusach } from '@praypal/contracts';
import { BirkatHamazonBase } from './BirkatHamazonBase';

export class BirkatHamazonEdotHaMizrach extends BirkatHamazonBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected addOpening(): void {
        this.addText(this.ctx.edot.BeforeBirkatHamazon, this.A.BlessingPreparation, true);
    }

    protected addPart2(): void {
        this.addText(this.T.BirkatHamazon_P8, this.A.BirkatHaoreach, true);
    }

    protected addEnding(): void {
        this.items.push(this.H.getOseShalom(this.dayInfo));
    }
}
