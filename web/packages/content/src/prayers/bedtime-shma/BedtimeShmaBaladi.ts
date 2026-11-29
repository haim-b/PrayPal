import { Nusach } from '@praypal/contracts';
import { BedtimeShmaBase } from './BedtimeShmaBase';

/** From the Tiklal (issue #22; see `tools/baladi-from-yadmeir.ts`): המפיל and the Shma. */
export class BedtimeShmaBaladi extends BedtimeShmaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    protected async createOverride(): Promise<void> {
        this.addText(this.T.BedtimeShma2);
        this.addText(this.T.KriatShma1);
    }
}
