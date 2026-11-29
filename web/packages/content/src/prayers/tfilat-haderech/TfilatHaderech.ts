import { Nusach } from '@praypal/contracts';
import { ParagraphsPrayerBase } from '../PrayerBase';

export class TfilatHaderech extends ParagraphsPrayerBase {
    static readonly textName = 'TfilatHaDerech';
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Sfard];

    protected getTitle(): string {
        return this.A.TfilatHaderechTitle;
    }

    protected async createOverride(): Promise<void> {
        this.addText(this.T.TfilatHaderech);
    }
}
