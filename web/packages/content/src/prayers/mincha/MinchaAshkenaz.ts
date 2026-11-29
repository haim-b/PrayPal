import { Nusach, Prayer } from '@praypal/contracts';
import { SpanModel } from '../models';
import { ShmoneEsreAshkenaz, ShmoneEsreBase } from '../shmone-esre';
import { MinchaSfard } from './MinchaSfard';

export class MinchaAshkenaz extends MinchaSfard {
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz];

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreAshkenaz(this.ctx, Prayer.Mincha);
    }

    protected addViduyAnd13Midot(_tachanun: SpanModel): void {}

    protected addLeDavid(): void {}
}
