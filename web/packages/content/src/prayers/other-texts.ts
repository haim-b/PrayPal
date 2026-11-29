/** The port of the Iggeret HaRamban document. */
import BooksJson from '../texts/Books.json';
import { ParagraphsPrayerBase } from './PrayerBase';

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
