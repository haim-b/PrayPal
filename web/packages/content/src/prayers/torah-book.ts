/** A book of the Torah to read through, a span for each chapter (new in this app, to read the te'amim). */
import { HebrewDateFormatter } from 'kosher-zmanim';
import type { TorahTexts } from './context';
import { csFormat } from './cs';
import { SpanModel } from './models';
import { SpansPrayerBase } from './PrayerBase';

/** The books, by the text parameter, which is also their name in `TorahTexts`. */
export const TORAH_BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'] as const;
export type TorahBookName = (typeof TORAH_BOOKS)[number];

const chapterFormatter = new HebrewDateFormatter();
chapterFormatter.setUseGershGershayim(false);
chapterFormatter.setUseFinalFormLetters(false);

/** `Torah`: the book the text parameter names. */
export class TorahBook extends SpansPrayerBase {
    static readonly textName = 'Torah';

    contentGenerationParameter: string | undefined;

    /** Set with the content, once the parameter names the book. */
    protected getTitle(): null {
        return null;
    }

    protected async createOverride(): Promise<void> {
        this.title = this.A[`${this.book}Title`];
        const book = this.ctx.torah[this.book];
        for (let chapter = 1; book[`Chapter${chapter}`] !== undefined; chapter++) {
            const verses = book[`Chapter${chapter}`].split('&').filter((verse) => verse !== '');
            const number = chapterFormatter.formatHebrewNumber(chapter);
            const span = new SpanModel(csFormat(this.A.PsalmVerseTitleFormat, number), verses.join(' '));
            span.shortTitle = number;
            this.items.push(span);
        }
    }

    private get book(): keyof TorahTexts {
        const book = this.contentGenerationParameter;
        if (!TORAH_BOOKS.includes(book as TorahBookName)) {
            throw new Error(`No Torah book ${book}.`);
        }
        return book as TorahBookName;
    }
}
