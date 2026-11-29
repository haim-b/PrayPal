import { Nusach } from '@praypal/contracts';
import { KiddushLevanahBase } from './KiddushLevanahBase';

export class KiddushLevanahBaladi extends KiddushLevanahBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    protected getTitle(): string {
        return this.A.BirkatHalevanahTitle;
    }

    protected addParts(): void {
        this.addPart('Tana');
        this.addPart();
        this.addPsalm(121);
        this.addPsalm(150);
        this.addPart('BeforeKadish');
        this.addKadish(this.A.KadishDerabananTitle, this.H.getKadishDerabanan(this.dayInfo, false));
        this.addPart('AfterKadish');
    }
}
