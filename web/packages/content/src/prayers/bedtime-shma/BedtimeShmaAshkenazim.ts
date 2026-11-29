import { Nusach } from '@praypal/contracts';
import { BedtimeShmaBase } from './BedtimeShmaBase';

export class BedtimeShmaAshkenazim extends BedtimeShmaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard, Nusach.Ashkenaz];

    protected async createOverride(): Promise<void> {
        const T = this.T;
        this.addText(T.BedtimeShma1);
        this.addText(T.KriatShma1);
        this.addText(T.VeyehiNoam);
        this.addText(T.BedtimeShma2);
        this.addText(T.BedtimeShma3);
        this.addText(T.BedtimeShma4);
        this.addText(T.BedtimeShma5);
        this.addText(T.BedtimeShma6);
        this.addText(T.BedtimeShma7);
        this.addText(T.BedtimeShma8);
        this.addText(this.P('Psalm128'));
        this.addText(T.BedtimeShma9);
        this.addText(T.BedtimeShma10);
    }
}
