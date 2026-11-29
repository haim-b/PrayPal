/** Ports of the Tfilat HaDerech and Iggeret HaRamban documents. */
import { Nusach } from '@praypal/contracts';
import BooksJson from '../texts/Books.json';
import { ParagraphsPrayerBase } from './PrayerBase';

export class TfilatHaderech extends ParagraphsPrayerBase {
    static readonly textName = 'TfilatHaDerech';
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz, Nusach.Baladi, Nusach.EdotMizrach, Nusach.Sfard];

    protected getTitle(): string {
        return this.A.TfilatHaderechTitle;
    }

    protected async createOverride(): Promise<void> {
        this.addText(this.T.TfilatHaderech);
    }
}

/** The text was a string literal in the C# class; `npm run texts` extracts it to Books.json. */
export class IggerretHaramban extends ParagraphsPrayerBase {
    static readonly textName = 'IggerretHaramban';

    protected getTitle(): string {
        return this.A.IgerretHarambanTitle;
    }

    protected async createOverride(): Promise<void> {
        this.addText(BooksJson.IggerretHaramban, null, false);
    }
}
