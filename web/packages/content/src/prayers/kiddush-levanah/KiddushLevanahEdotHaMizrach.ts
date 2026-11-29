import { Nusach } from '@praypal/contracts';
import { KiddushLevanahBase } from './KiddushLevanahBase';

export class KiddushLevanahEdotHaMizrach extends KiddushLevanahBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected getTitle(): string {
        return this.A.BirkatHalevanahTitle;
    }

    protected addParts(): void {
        this.addPsalm(19);
        this.addPart('AfterPsalm19');
        this.addPsalm(148, [1, 2, 3, 4, 5, 6]);
        this.addPsalm(8, [4, 10]);
        this.addPart();
        this.addPsalm(121);
        this.addPsalm(150);
        this.addPart('Tana');
        this.addKadish(this.A.KadishDerabananTitle, this.H.getKadishDerabanan(this.dayInfo, false));
        this.addPart('AfterKadish');
    }
}
