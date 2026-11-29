import { Nusach } from '@praypal/contracts';
import { TfilatHaderech } from './TfilatHaderech';

/** From the Tiklal (issue #22; see `tools/baladi-from-yadmeir.ts`), ending with Psalm 121. */
export class TfilatHaderechBaladi extends TfilatHaderech {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    protected async createOverride(): Promise<void> {
        await super.createOverride();

        const psalm = this.H.getPsalm(121);
        const paragraph = psalm.paragraphs[0];
        paragraph.title = psalm.title;
        this.addParagraph(paragraph);
    }
}
