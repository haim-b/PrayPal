import { Nusach } from '@praypal/contracts';
import { HunnukahCandles } from './HunnukahCandles';

/** From the Tiklal (issue #22; see `tools/baladi-from-yadmeir.ts`). */
export class HannukahCandlesBaladi extends HunnukahCandles {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** No מעוז צור: Psalm 30, which some add. */
    protected addMaozTzur(): void {
        this.items.push(this.H.getPsalm(30));
    }
}
