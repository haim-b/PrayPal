import { Nusach } from '@praypal/contracts';
import { HunnukahCandles } from './HunnukahCandles';

export class HannukahCandlesEdotHaMizrach extends HunnukahCandles {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected addHanerotHalalu(): void {
        super.addHanerotHalalu();

        this.items.push(this.H.getPsalm(30));
    }
}
