/** Port of `PrayersHelper.cs`. Instance methods instead of statics, because the texts come from the context. */
import { HebrewDateFormatter, JewishCalendar } from 'kosher-zmanim';
import { Nusach } from '@praypal/contracts';
import { cloneCalendar, legacyIsCholHamoed, legacyYomTovIndex } from '../day/calendar';
import type { DayJewishInfo } from '../day/DayJewishInfo';
import { csFormat, isNullOrEmpty } from './cs';
import type { ContentContext } from './context';
import { ParagraphModel, RunModel, SpanModel } from './models';

const psalmFormatter = new HebrewDateFormatter();
psalmFormatter.setUseGershGershayim(false);
psalmFormatter.setUseFinalFormLetters(false);

/** `PrayersHelper.CreateParagraphForStringFormat(text, argument, isHighlighted, isBold, title, isCollapsible)`. */
export function createParagraphForStringFormat(
    text: string,
    argument: string | null | undefined,
    isHighlighted: boolean,
    isBold: boolean,
    title: string | null | undefined,
    isCollapsible: boolean,
): ParagraphModel | null {
    const texts = csFormat(text, '|').split('|');

    if (texts.length === 0) {
        return null;
    }

    const p = new ParagraphModel(title, texts[0]);
    p.isCollapsible = isCollapsible;

    if (texts.length === 1) {
        return p;
    }

    if (!isNullOrEmpty(argument)) {
        p.add(new RunModel(argument, isHighlighted, isBold));
    }

    if (texts.length > 1 && !isNullOrEmpty(texts[1])) {
        p.add(texts[1]);
    }

    return p;
}

/** `PrayersHelper.CreateParagraphForStringFormat(format, title, isCollapsible, params RunModel[] args)`. */
export function createParagraphForStringFormatRuns(
    format: string,
    title: string | null | undefined,
    isCollapsible: boolean,
    ...args: (RunModel | null)[]
): ParagraphModel | null {
    if (isNullOrEmpty(format)) {
        throw new Error("ArgumentException: 'format' cannot be null or empty");
    }

    const texts: (string | RunModel | null)[] = csFormat(format, '|').split('|');

    if (texts.length === 0) {
        return null;
    }

    // Add arg placeholders:
    for (let i = 0; i < args.length; i++) {
        texts.splice(i + 1, 0, args[i]);
    }

    const runs: RunModel[] = [];
    for (const o of texts) {
        if (o === null || o === undefined) {
            continue;
        } else if (o instanceof RunModel) {
            runs.push(o);
            continue;
        }
        if (!isNullOrEmpty(o)) {
            runs.push(new RunModel(o));
        }
    }

    const p = new ParagraphModel(title, runs);
    p.isCollapsible = isCollapsible;
    return p;
}

/** `PrayersHelper.CreateParagraphForStringFormat(format, params RunModel[] args)`. */
export function createParagraphForStringFormatArgs(format: string, ...args: (RunModel | null)[]): ParagraphModel | null {
    return createParagraphForStringFormatRuns(format, null, false, ...args);
}

/** Marks a Kadish's paragraphs, for the praying modes (issue #70). */
function asKadish(paragraphs: ParagraphModel[]): ParagraphModel[] {
    paragraphs.forEach((p) => (p.part = 'kadish'));
    return paragraphs;
}

export class PrayersHelper {
    constructor(private readonly ctx: ContentContext) {}

    private get T() {
        return this.ctx.current;
    }

    private get A() {
        return this.ctx.app;
    }

    getYaalehVeYavo(dayInfo: DayJewishInfo): ParagraphModel | null {
        if (dayInfo.jewishCalendar.isRoshChodesh()) {
            return createParagraphForStringFormat(this.T.YaalehVeyavo, this.T.YaalehVeyavoRoshHodesh, false, true, this.A.YaalehVeyavoRoshHodeshTitle, false);
        }

        const yomTov = dayInfo.yomTov;

        if (yomTov === JewishCalendar.SUCCOS || yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTov === JewishCalendar.HOSHANA_RABBA) {
            return createParagraphForStringFormat(this.T.YaalehVeyavo, this.T.YaalehVeyavoSukkot, false, true, this.A.YaalehVeyavoSukkotTitle, false);
        }

        if (yomTov === JewishCalendar.PESACH || yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            return createParagraphForStringFormat(this.T.YaalehVeyavo, this.T.YaalehVeyavoPesach, false, true, this.A.YaalehVeyavoPesachTitle, false);
        }

        return null;
    }

    getOseShalom(dayInfo: DayJewishInfo): ParagraphModel {
        return createParagraphForStringFormat(
            this.T.OseShalom,
            dayInfo.aseretYameyTshuva ? this.T.OseShalomAseretYamim : this.T.OseShalomRegular,
            false,
            dayInfo.aseretYameyTshuva,
            null,
            false,
        )!;
    }

    getPsalm(num: number, useVersePrefixInTitle = false): SpanModel {
        if (num <= 0 || num > 150) {
            throw new RangeError('Number ' + num + ' is not valid for psalm verse.');
        }

        const hebrewNumber = psalmFormatter.formatHebrewNumber(num);

        const span = new SpanModel(csFormat(useVersePrefixInTitle ? this.A.PsalmVerseTitleFormat : this.A.PsalmTitle, hebrewNumber));
        span.shortTitle = hebrewNumber;
        span.add(new ParagraphModel(this.ctx.psalm('Psalm' + num) as string));
        return span;
    }

    /**
     * Some verses of a psalm, as `getPsalm` (new in this app, for Kiddush Levanah, issue #58). Verses are numbered from
     * 1, as in the book; the psalms' texts end each verse with a period or a colon.
     */
    getPsalmVerses(num: number, verses: readonly number[], useVersePrefixInTitle = false): SpanModel {
        const span = this.getPsalm(num, useVersePrefixInTitle);
        const all = span.paragraphs[0].content
            .map((run) => run.text)
            .join('')
            .trim()
            .split(/(?<=[.:׃])\s+/);
        const missing = verses.find((verse) => verse < 1 || verse > all.length);
        if (missing !== undefined) {
            throw new RangeError(`Psalm ${num} has no verse ${missing}.`);
        }

        span.paragraphs[0] = new ParagraphModel(verses.map((verse) => all[verse - 1]).join(' '));
        return span;
    }

    /**
     * Megillat Eicha (issue #57), a paragraph for each chapter; the verse before the last, השיבנו, is said again at the
     * end. Undefined when it wasn't loaded.
     */
    getEicha(): SpanModel | undefined {
        const chapters = this.ctx.eichaChapters;
        if (!chapters) {
            return undefined;
        }

        const span = new SpanModel(this.A.EichaTitle);
        chapters.forEach((verses, i) => {
            const isLast = i === chapters.length - 1;
            const text = [...verses, ...(isLast ? [verses[verses.length - 2]] : [])].join(' ');
            span.add(new ParagraphModel(csFormat(this.A.ChapterTitleFormat, psalmFormatter.formatHebrewNumber(i + 1)), text));
        });
        return span;
    }

    getHalfKadish(dayInfo: DayJewishInfo, includeTitle = true, isCollapsible = true, isExpanded = false): ParagraphModel {
        const p = createParagraphForStringFormat(
            this.T.HaziKadish,
            dayInfo.aseretYameyTshuva ? this.T.KadishLeelaAYT : this.T.KadishLeelaRegular,
            false,
            dayInfo.aseretYameyTshuva,
            includeTitle ? this.A.HaziKadishTitle : null,
            isCollapsible,
        )!;
        p.isExpanded = isExpanded;
        p.part = 'kadish';
        return p;
    }

    getFullKadish(dayInfo: DayJewishInfo): ParagraphModel[] {
        return asKadish([
            createParagraphForStringFormat(
                this.T.KadishShalem,
                dayInfo.aseretYameyTshuva ? this.T.KadishLeelaAYT : this.T.KadishLeelaRegular,
                false,
                dayInfo.aseretYameyTshuva,
                null,
                false,
            )!,
            this.getOseShalom(dayInfo),
        ]);
    }

    getKadishYatom(dayInfo: DayJewishInfo, includeTitle = true): ParagraphModel[] {
        const paragraphs = asKadish([
            createParagraphForStringFormat(
                this.T.KadishYatom,
                dayInfo.aseretYameyTshuva ? this.T.KadishLeelaAYT : this.T.KadishLeelaRegular,
                false,
                dayInfo.aseretYameyTshuva,
                includeTitle ? this.A.KadishYatomTitle : null,
                false,
            )!,
            this.getOseShalom(dayInfo),
        ]);
        paragraphs.forEach((p) => (p.isKadishYatom = true));
        return paragraphs;
    }

    getKadishDerabanan(dayInfo: DayJewishInfo, includeTitle = true): ParagraphModel[] {
        if (this.ctx.env.nusach === Nusach.Baladi) {
            // Baladi's own (דעתיד לחדתא), which has its ending in it and doesn't change in Aseret Yemei Teshuva.
            return asKadish([new ParagraphModel(includeTitle ? this.A.KadishDerabananTitle : null, this.ctx.baladi.KadishDeAtid)]);
        }

        return asKadish([
            createParagraphForStringFormat(
                this.T.KadishDerabanan,
                dayInfo.aseretYameyTshuva ? this.T.KadishLeelaAYT : this.T.KadishLeelaRegular,
                false,
                dayInfo.aseretYameyTshuva,
                includeTitle ? this.A.KadishDerabananTitle : null,
                false,
            )!,
            this.getOseShalom(dayInfo),
        ]);
    }

    getNefilatApayim(nusach: Nusach): string {
        if (nusach === Nusach.Sfard || nusach === Nusach.Ashkenaz || nusach === Nusach.Baladi) {
            return this.T.NefilatApaim;
        } else if (nusach === Nusach.EdotMizrach) {
            return this.ctx.P('Psalm25') + this.ctx.edot.NefilatApayimEnding;
        }

        return '';
    }
}

/** `PrayersHelper.ShouldSayLeDavid`. */
export function shouldSayLeDavid(dayInfo: DayJewishInfo): boolean {
    const jc = dayInfo.jewishCalendar;
    return jc.getJewishMonth() === 6 || (jc.getJewishMonth() === 7 && jc.getJewishDayOfMonth() <= 21);
}

/** `PrayersHelper.IsTfillinTime`. */
export function isTfillinDay(dayInfo: DayJewishInfo): boolean {
    return !legacyIsCholHamoed(dayInfo.jewishCalendar) && dayInfo.yomTov !== JewishCalendar.HOSHANA_RABBA;
}

/** `PrayersHelper.IsMussafDay`. */
export function isMussafDay(dayInfo: DayJewishInfo): boolean {
    return dayInfo.jewishCalendar.isRoshChodesh() || legacyIsCholHamoed(dayInfo.jewishCalendar) || dayInfo.yomTov === JewishCalendar.HOSHANA_RABBA;
}

/** `PrayersHelper.IsAfterYomKippur`. */
export function isDayAfterYomKippur(dayInfo: DayJewishInfo): boolean {
    const yesterday = cloneCalendar(dayInfo.jewishCalendar);
    yesterday.back();
    return legacyYomTovIndex(yesterday) === JewishCalendar.YOM_KIPPUR;
}
