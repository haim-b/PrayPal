/** Port of `Parashot.cs`: the weekday Torah readings. */
import { JewishCalendar, Parsha } from 'kosher-zmanim';
import { cloneCalendar, forwardOneDay, legacyYomTovIndex } from '../day/calendar';
import { csFormat } from './cs';
import type { ContentContext, TorahTexts } from './context';
import { ParagraphModel, RunModel } from './models';

class ParashaMarks {
    readonly thirdReaderLength: number;

    constructor(
        readonly bookNumber: number,
        readonly chapter: number,
        readonly firstReaderStart: number,
        readonly secondReaderStart: number,
        readonly thirdReaderStart: number,
        thirdReaderLast: number,
        thirdReaderLength?: number,
    ) {
        const length = thirdReaderLast - thirdReaderStart + 1;
        if (length <= 0) {
            throw new Error("ArgumentException: Third reader's last pasuk is invalid.");
        }
        this.thirdReaderLength = thirdReaderLength ?? length;
    }

    static withThirdAsLength(bookNumber: number, chapter: number, first: number, second: number, third: number, thirdLength: number) {
        return new ParashaMarks(bookNumber, chapter, first, second, third, 1000, thirdLength);
    }
}

const M = (b: number, c: number, f: number, s: number, t: number, l: number) => new ParashaMarks(b, c, f, s, t, l);
const L = ParashaMarks.withThirdAsLength;

/** Indexed by the C# library's parasha index (see `legacyParshaIndex`). */
const parashotToReadingMarks: readonly ParashaMarks[] = [
    M(1, 1, 1, 6, 9, 13), // Bereshit
    M(1, 6, 9, 17, 20, 22), // Noah
    M(1, 12, 1, 4, 7, 13), // Lech Lecha
    M(1, 18, 1, 6, 9, 14), // Vayera
    M(1, 23, 1, 6, 11, 16), // Chayey Sarah
    L(1, 25, 19, 23, 27, 13), // Toldot
    M(1, 28, 10, 13, 18, 22), // Vayetze
    M(1, 32, 4, 7, 10, 13), // Vayshlach
    M(1, 37, 1, 4, 8, 11), // Vayeshev
    M(1, 41, 1, 5, 8, 16), // Miketz
    M(1, 44, 18, 21, 25, 30), // Vaygash
    M(1, 47, 28, 1, 4, 9), // Vayechi

    M(2, 1, 1, 8, 13, 17), // Shmot
    M(2, 6, 2, 6, 14, 17), // Va'era
    M(2, 10, 1, 4, 7, 11), // Bo
    M(2, 13, 17, 1, 5, 8), // Beshalach
    M(2, 18, 1, 5, 9, 12), // Itro
    M(2, 21, 1, 4, 7, 19), // Mishpatim
    M(2, 25, 1, 6, 10, 16), // Truma
    M(2, 27, 20, 6, 10, 12), // Tetzaveh
    M(2, 30, 11, 14, 17, 21), // Ki Tisa
    M(2, 35, 1, 4, 11, 20), // Vayak'hel
    L(2, 38, 21, 24, 28, 5), // Pkudey

    M(3, 1, 1, 5, 10, 13), // Vaykra
    M(3, 6, 1, 4, 7, 11), // Tzav
    M(3, 9, 1, 7, 11, 16), // Shmini
    M(3, 12, 1, 5, 1, 5), // Tazria
    M(3, 14, 1, 6, 10, 12), // Metzora
    M(3, 16, 1, 7, 12, 17), // Achrey Mot
    M(3, 19, 1, 5, 11, 14), // Kdoshim
    M(3, 21, 1, 7, 13, 15), // Emor
    M(3, 25, 1, 4, 8, 13), // Behar
    M(3, 26, 3, 6, 10, 13), // Bechukotay

    M(4, 1, 1, 5, 17, 19), // Bamidbar
    M(4, 4, 21, 25, 29, 37), // Naso
    M(4, 8, 1, 5, 10, 14), // Beha'alotecha
    M(4, 13, 1, 4, 17, 20), // Shlach Lecha
    M(4, 16, 1, 4, 8, 13), // Korach
    M(4, 19, 1, 7, 10, 17), // Chukat
    M(4, 22, 2, 5, 8, 12), // Balak
    L(4, 25, 10, 13, 16, 7), // Pinchas
    M(4, 30, 2, 10, 14, 17), // Matot
    M(4, 33, 1, 4, 7, 10), // Masey

    M(5, 1, 1, 4, 8, 11), // Dvarim
    M(5, 3, 23, 26, 5, 8), // Va'etchanan
    M(5, 7, 12, 22, 4, 10), // Ekev
    M(5, 11, 26, 32, 6, 10), // Re'e
    M(5, 16, 18, 21, 11, 20), // Shoftim
    L(5, 21, 10, 15, 18, 4), // Ki Tetze
    M(5, 26, 1, 4, 9, 11), // Ki Tavo
    M(5, 29, 9, 12, 15, 28), // Nitzavim
    M(5, 31, 1, 4, 7, 13), // Vayelech
    M(5, 32, 1, 7, 13, 18), // Ha'azinu
    M(2, 35, 1, 4, 11, 20), // Vayak'hel-Pkudey
    M(3, 12, 1, 5, 1, 5), // Tazria-Metzora
    M(3, 16, 1, 7, 12, 17), // Achrey Mot-Kdoshim
    M(3, 25, 1, 4, 8, 13), // Behar-Bechukotay
    M(4, 19, 1, 7, 10, 17), // Chukat-Balak
    M(4, 30, 2, 10, 14, 17), // Matot-Masey
    M(5, 29, 9, 12, 15, 28), // Nitzavim-Vayelech
    M(5, 33, 1, 8, 13, 17), // Vezot HaBracha
];

const cholHamoeldPesach: readonly ParashaMarks[] = [
    M(3, 22, 26, 9, 15, 44),
    M(2, 13, 1, 5, 11, 16),
    M(2, 22, 24, 27, 6, 19),
    M(2, 34, 1, 4, 18, 26),
    M(4, 9, 1, 6, 9, 14),
];

/**
 * The parasha index of the C# library: -1 for none, 0 (Bereshit) to 52 (Ha'azinu) for single parashot,
 * then 53 to 59 for the double ones. `kosher-zmanim` numbers them from 1 and puts Vezot HaBracha (54)
 * before the double ones (55-61); Vezot HaBracha maps to 60, the slot the marks table gives it.
 */
export function legacyParshaIndex(jc: JewishCalendar): number {
    const parsha = jc.getParsha();
    if (parsha === Parsha.NONE || parsha > Parsha.NITZAVIM_VAYEILECH) {
        return -1;
    }
    if (parsha <= Parsha.HAAZINU) {
        return parsha - 1;
    }
    if (parsha === Parsha.VZOS_HABERACHA) {
        return 60;
    }
    return parsha - 2;
}

export class Parashot {
    constructor(private readonly ctx: ContentContext) {}

    private get A() {
        return this.ctx.app;
    }

    /** Lazy like the C# iterators: a reader whose verses fail ends the sequence there. */
    getParashaReadingForShacharit(
        jc: JewishCalendar,
        isPurim = legacyYomTovIndex(jc) === JewishCalendar.PURIM,
    ): Iterable<ParagraphModel> {
        if (jc.isRoshChodesh()) {
            return jc.isChanukah() ? this.getRoshChodeshHanukkah(jc) : this.getRoshChodesh();
        }

        const yomTovIndex = legacyYomTovIndex(jc);

        if (yomTovIndex === JewishCalendar.CHOL_HAMOED_PESACH) {
            return this.getCholHaMoedPesach(jc);
        }

        if (yomTovIndex === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTovIndex === JewishCalendar.HOSHANA_RABBA) {
            return this.getCholHaMoedSukkot(jc);
        }

        if (isPurim) {
            return this.getPurim();
        }

        if (jc.isChanukah()) {
            return this.getHanukkah(jc);
        }

        if (yomTovIndex === JewishCalendar.TISHA_BEAV) {
            return this.getAv9th();
        } else if (jc.isTaanis()) {
            return this.getTeanit();
        }

        return this.getMondayAndThursday(jc);
    }

    *getParashaReadingForMincha(jc: JewishCalendar): Iterable<ParagraphModel> {
        if (!jc.isTaanis()) {
            return;
        }

        yield* this.getTeanit();
        yield* this.createHaftarah(this.A.TeanitHaftarah);
    }

    private *getAv9th(): Iterable<ParagraphModel> {
        const chapter = this.getChapter(this.getBook(5), 4);

        yield new ParagraphModel(this.A.CohenTitle, flatten(getPsukimByRange(25, 29, chapter, null)));
        yield new ParagraphModel(this.A.LeviTitle, flatten(getPsukimByRange(30, 35, chapter, null)));
        yield new ParagraphModel(this.A.IsraelTitle, flatten(getPsukimByRange(36, 40, chapter, null)));
        yield* this.createHaftarah(this.A.Av9thHaftarah);
    }

    private *getPurim(): Iterable<ParagraphModel> {
        const chapter = this.getChapter(this.getBook(2), 17);

        yield new ParagraphModel(this.A.CohenTitle, flatten(getPsukimByFirstAndLength(8, 3, chapter, null)));
        yield new ParagraphModel(this.A.LeviTitle, flatten(getPsukimByFirstAndLength(11, 3, chapter, null)));
        yield new ParagraphModel(this.A.IsraelTitle, flatten(getPsukimByFirstAndLength(14, 3, chapter, null)));
    }

    private *getTeanit(): Iterable<ParagraphModel> {
        yield new ParagraphModel(this.A.CohenTitle, new RunModel(this.A.TeanitReadingCohen));
        yield new ParagraphModel(this.A.LeviTitle, new RunModel(this.A.TeanitReadingLevi));
        yield new ParagraphModel(this.A.IsraelTitle, new RunModel(this.A.TeanitReadingIsrael));
    }

    private *createHaftarah(haftarah: string): Iterable<ParagraphModel> {
        // The blessings are said only in a minyan (issue #70).
        const blessing = (title: string, text: string) => {
            const p = new ParagraphModel(title, text);
            p.part = 'minyan';
            return p;
        };
        yield blessing(this.A.HaftarahBlessingTitle, this.ctx.current.BeforeHaftarahBlessing);
        yield new ParagraphModel(this.A.HaftarahTitle, new RunModel(haftarah));
        yield blessing(this.A.AfterHaftarahTitle, this.ctx.current.AfterHaftarahBlessing);
    }

    private *getCholHaMoedPesach(jc: JewishCalendar): Iterable<ParagraphModel> {
        const getEffectiveCholHaMoedDay = (): number => {
            // The readings go by the date in Israel and abroad alike: abroad, the 16th is Yom Tov and Chol HaMoed starts
            // on the 17th with the same reading as in Israel. (The C# code used to add a day abroad, which moved every
            // reading a day off and left the 20th with none.)
            const dayOfMonth = jc.getJewishDayOfMonth();

            if (dayOfMonth === 16) {
                return 1;
            }
            if (dayOfMonth === 17) {
                return 2;
            }
            if (dayOfMonth === 18) {
                return jc.getDayOfWeek() === 1 ? 2 : 3;
            }
            if (dayOfMonth === 19) {
                return jc.getDayOfWeek() === 2 ? 3 : 4;
            }
            if (dayOfMonth === 20) {
                return 5;
            }
            return -1;
        };

        const dayOfCholHaMoed = getEffectiveCholHaMoedDay();

        if (dayOfCholHaMoed === -1) {
            this.ctx.env.logger.error(
                `Effective Chol HaMoed Pessach day could not be calculated on ${jc.toString()}. In Israel: ${jc.getInIsrael()}.`,
            );
            return;
        }

        const marks = cholHamoeldPesach[dayOfCholHaMoed - 1];

        const book = this.getBook(marks.bookNumber);
        const chapter = this.getChapter(book, marks.chapter);
        const nextChapterFactory = () => this.getChapter(book, marks.chapter + 1);

        yield* marksToParagraphs(this.A, marks, chapter, nextChapterFactory);

        const numbers = this.getChapter(this.getBook(4), 28);
        yield new ParagraphModel(this.A.FourthTorahReaderTitle, flatten(getPsukimByFirstAndLength(19, 7, numbers, null)));
    }

    private *getCholHaMoedSukkot(jc: JewishCalendar): Iterable<ParagraphModel> {
        let firstPasuk = 17;
        let cholHaMoedDay = jc.getJewishDayOfMonth() - 15; // The 16th is the first day.

        if (!jc.getInIsrael()) {
            cholHaMoedDay--; // Abroad, Chol HaMoed starts a day later. So 17th is the 1st day, not the 2nd.
        }

        const pasukMultiplyingFactor = cholHaMoedDay - 1;

        const chapter = this.getChapter(this.getBook(4), 29);

        firstPasuk += 3 * pasukMultiplyingFactor;

        yield new ParagraphModel(this.A.For4TorahOlimTitle, flatten(getPsukimByFirstAndLength(firstPasuk, 3, chapter, null)));
    }

    private *getHanukkah(jc: JewishCalendar): Iterable<ParagraphModel> {
        const day = jc.getDayOfChanukah();

        const book = this.getBook(4);
        const part1Factory = () => this.getChapter(book, 6);
        const part2 = this.getChapter(book, 7);
        const part3Factory = () => this.getChapter(book, 8);

        let cohen: string;
        let levi: string;

        switch (day) {
            case 1:
                yield new ParagraphModel(this.A.CohenTitle, flatten(getPsukimByRange(22, 11, part1Factory(), () => part2)));
                yield new ParagraphModel(this.A.LeviTitle, flatten(getPsukimByFirstAndLength(12, 3, part2, null)));
                yield new ParagraphModel(this.A.IsraelTitle, flatten(getPsukimByFirstAndLength(15, 3, part2, null)));
                return;
            case 2:
                cohen = flatten(getPsukimByFirstAndLength(18, 3, part2, null));
                levi = flatten(getPsukimByFirstAndLength(21, 3, part2, null));
                break;
            case 3:
                cohen = flatten(getPsukimByFirstAndLength(24, 3, part2, null));
                levi = flatten(getPsukimByFirstAndLength(27, 3, part2, null));
                break;
            case 4:
                cohen = flatten(getPsukimByFirstAndLength(30, 3, part2, null));
                levi = flatten(getPsukimByFirstAndLength(33, 3, part2, null));
                break;
            case 5:
                cohen = flatten(getPsukimByFirstAndLength(36, 3, part2, null));
                levi = flatten(getPsukimByFirstAndLength(39, 3, part2, null));
                break;
            case 6:
                cohen = flatten(getPsukimByFirstAndLength(42, 3, part2, null));
                levi = flatten(getPsukimByFirstAndLength(45, 3, part2, null));
                break;
            case 7:
                cohen = flatten(getPsukimByFirstAndLength(48, 3, part2, null));
                levi = flatten(getPsukimByFirstAndLength(51, 3, part2, null));
                break;
            case 8:
                yield new ParagraphModel(this.A.CohenTitle, flatten(getPsukimByFirstAndLength(54, 3, part2, null)));
                yield new ParagraphModel(this.A.LeviTitle, flatten(getPsukimByFirstAndLength(57, 3, part2, null)));
                yield new ParagraphModel(this.A.IsraelTitle, flatten(getPsukimByRange(60, 4, part2, part3Factory)));
                return;
            default:
                return;
        }

        // on Day 2-7 of Hanukkah:
        yield new ParagraphModel(this.A.CohenTitle, cohen);
        yield new ParagraphModel(this.A.LeviTitle, levi);
        yield new ParagraphModel(this.A.IsraelTitle, flatten([cohen, levi]));
    }

    /**
     * Rosh Chodesh Tevet (Hanukkah day 6 or 7): three readers in the Rosh Chodesh reading, Israel reading to its end,
     * and a fourth reader in the second book with the day's Nasi only (Shulchan Aruch 684:3).
     * The Xamarin app also read the Rosh Chodesh fourth reader, and gave the second book every Hanukkah reader
     * of the day, where Israel repeats Cohen and Levi (issue #54).
     */
    private *getRoshChodeshHanukkah(jc: JewishCalendar): Iterable<ParagraphModel> {
        const chapter = this.getChapter(this.getBook(4), 28);

        yield new ParagraphModel(this.A.CohenTitle, flatten(getPsukimByRange(1, 3, chapter, null)));
        yield new ParagraphModel(this.A.LeviTitle, flatten(getPsukimByRange(3, 5, chapter, null)));
        yield new ParagraphModel(this.A.IsraelTitle, flatten(getPsukimByRange(6, 15, chapter, null)));

        // Day n's Nasi starts at Numbers 7:(6n + 6): day 6 is 7:42-47, day 7 is 7:48-53.
        const firstPasuk = 6 * jc.getDayOfChanukah() + 6;
        yield new ParagraphModel(
            csFormat(this.A.InSecondBookAliyaTitle_F0, this.A.FourthTorahReaderTitle),
            flatten(getPsukimByFirstAndLength(firstPasuk, 6, this.getChapter(this.getBook(4), 7), null)),
        );
    }

    private *getRoshChodesh(): Iterable<ParagraphModel> {
        const chapter = this.getChapter(this.getBook(4), 28);

        yield new ParagraphModel(this.A.CohenTitle, flatten(getPsukimByRange(1, 3, chapter, null)));
        yield new ParagraphModel(this.A.LeviTitle, flatten(getPsukimByRange(3, 5, chapter, null)));
        yield new ParagraphModel(this.A.IsraelTitle, flatten(getPsukimByRange(6, 10, chapter, null)));
        yield new ParagraphModel(this.A.FourthTorahReaderTitle, flatten(getPsukimByFirstAndLength(11, 5, chapter, null)));
    }

    /** Not an iterator in C#: the parasha lookup runs right away; only the readers are lazy. */
    private getMondayAndThursday(jc: JewishCalendar): Iterable<ParagraphModel> {
        if (jc.getDayOfWeek() !== 2 && jc.getDayOfWeek() !== 5) {
            return [];
        }

        if (jc.getDayOfWeek() < 7) {
            jc = cloneCalendar(jc);

            // Keep moving forward while it's neither Shabbat, not has a concrete parasha (like before holidays)
            do {
                forwardOneDay(jc);
            } while (jc.getDayOfWeek() < 7 || legacyParshaIndex(jc) === -1);
        }

        const marks = parashotToReadingMarks[legacyParshaIndex(jc)];

        const book = this.getBook(marks.bookNumber);
        const chapter = this.getChapter(book, marks.chapter);
        const nextChapterFactory = () => this.getChapter(book, marks.chapter + 1);

        return marksToParagraphs(this.A, marks, chapter, nextChapterFactory);
    }

    private getChapter(book: Readonly<Record<string, string>>, chapter: number): string[] {
        const text = book['Chapter' + chapter];
        if (text === undefined) {
            throw new Error(`NullReferenceException: no Chapter${chapter}`);
        }
        return text.split('&').filter((s) => s !== '');
    }

    private getBook(bookNumber: number): Readonly<Record<string, string>> {
        const torah: TorahTexts = this.ctx.torah;
        switch (bookNumber) {
            case 1:
                return torah.Genesis;
            case 2:
                return torah.Exodus;
            case 3:
                return torah.Leviticus;
            case 4:
                return torah.Numbers;
            case 5:
                return torah.Deuteronomy;
            default:
                throw new Error(`Invalid Torah book number ${bookNumber}.`);
        }
    }
}

type ChapterFactory = (() => string[]) | null;

function* marksToParagraphs(
    A: ContentContext['app'],
    marks: ParashaMarks,
    chapter: string[],
    nextChapterFactory: ChapterFactory,
): Iterable<ParagraphModel> {
    yield new ParagraphModel(A.CohenTitle, flatten(getPsukimByRange(marks.firstReaderStart, marks.secondReaderStart - 1, chapter, nextChapterFactory)));

    if (marks.secondReaderStart < marks.firstReaderStart) {
        // We moved to the next chapter:
        chapter = callFactory(nextChapterFactory);
        nextChapterFactory = null;
    }
    yield new ParagraphModel(A.LeviTitle, flatten(getPsukimByRange(marks.secondReaderStart, marks.thirdReaderStart - 1, chapter, nextChapterFactory)));

    if (marks.thirdReaderStart < marks.secondReaderStart) {
        // We moved to the next chapter:
        chapter = callFactory(nextChapterFactory);
        nextChapterFactory = null;
    }

    yield new ParagraphModel(A.IsraelTitle, flatten(getPsukimByFirstAndLength(marks.thirdReaderStart, marks.thirdReaderLength, chapter, nextChapterFactory)));
}

/** Calling a null delegate throws in C#. */
function callFactory(factory: ChapterFactory): string[] {
    if (!factory) {
        throw new Error('NullReferenceException: no next chapter');
    }
    return factory();
}

function flatten(psukim: Iterable<string>): string {
    return [...psukim].join(' ');
}

function getPsukimByRange(readerStart: number, readerEnd: number, chapter: string[], nextChapterFactory: ChapterFactory): string[] {
    if (readerEnd === 0) {
        // Means read until the end
        readerEnd = chapter.length;
    }

    let count = readerEnd - readerStart + 1; // Pasuk 1 to 3 are 3 psukim, not 2, so we add 1

    if (count <= 0) {
        count = chapter.length - readerStart + readerEnd;
    }

    return getPsukimByFirstAndLength(readerStart, count, chapter, nextChapterFactory);
}

function getPsukimByFirstAndLength(firstReaderStart: number, count: number, chapter: string[], nextChapterFactory: ChapterFactory): string[] {
    const result: string[] = [];
    const start = firstReaderStart - 1;
    const at = (list: string[], i: number) => {
        if (i < 0 || i >= list.length) {
            throw new RangeError(`IndexOutOfRangeException: ${i}`);
        }
        return list[i].trim();
    };

    if (start + count <= chapter.length) {
        // All in the same chapter
        for (let i = start; i < start + count; i++) {
            result.push(at(chapter, i));
        }
        return result;
    }

    for (let i = start; i < chapter.length; i++) {
        result.push(at(chapter, i));
    }

    const nextChapter = callFactory(nextChapterFactory);

    // Remove from the total count the amount of items we already added, then make zero-based.
    count = count - (chapter.length - firstReaderStart) - 1;

    for (let i = 0; i < count; i++) {
        result.push(at(nextChapter, i));
    }

    return result;
}
