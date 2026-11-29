import { Nusach } from '@praypal/contracts';
import { KiddushLevanahBase } from './KiddushLevanahBase';

export class KiddushLevanahAshkenaz extends KiddushLevanahBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz];

    protected addParts(): void {
        this.addPsalm(148, [1, 2, 3, 4, 5, 6]);
        this.addPart();
        this.addPsalm(121);
        this.addPsalm(150);
        this.addPart('Tana');
        this.addPsalm(67);
        this.addAleinuAndKadishYatom();
    }
}
