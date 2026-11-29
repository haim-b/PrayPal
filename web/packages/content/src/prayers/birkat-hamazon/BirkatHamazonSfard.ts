import { Nusach } from '@praypal/contracts';
import { BirkatHamazonBase } from './BirkatHamazonBase';

/** Named BirkatHamazonSfard in C# (in BirkatHamazonAshkenazim.cs); used for Sfard and Ashkenaz. */
export class BirkatHamazonSfard extends BirkatHamazonBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard, Nusach.Ashkenaz];

    protected addOpening(): void {
        if (this.dayInfo.isTachanunDay(Nusach.Sfard)) {
            this.addText(this.P('Psalm137'));
        } else {
            this.addText(this.P('Psalm126'));
        }
    }

    protected addPart3(): void {
        this.addText(this.T.BirkatHamazon_P9);
    }
}
