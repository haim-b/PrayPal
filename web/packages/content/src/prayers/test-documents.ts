/** Test helpers: generates a document the way the app does, with the bundled texts. */
import { DummyLogger } from 'logger-interface';
import { Gender, isTextContent, NotificationException, Nusach, type PurimDays, type ParagraphPart, type TextDocument } from '@praypal/contracts';
import { createJewishCalendar } from '../day/calendar';
import { DayJewishInfo } from '../day/DayJewishInfo';
import Deuteronomy from '../texts/Deuteronomy.json';
import Exodus from '../texts/Exodus.json';
import Genesis from '../texts/Genesis.json';
import Leviticus from '../texts/Leviticus.json';
import Numbers from '../texts/Numbers.json';
import PrayersAshkenaz from '../texts/PrayersAshkenaz.json';
import PrayersBaladi from '../texts/PrayersBaladi.json';
import PrayersEdotMizrach from '../texts/PrayersEdotMizrach.json';
import PrayersSfard from '../texts/PrayersSfard.json';
import Psalms from '../texts/Psalms.json';
import Kinnot from '../texts/Kinnot.json';
import Lamentations from '../texts/Lamentations.json';
import Slichot from '../texts/Slichot.json';
import { ContentContext } from './context';
import type { ParagraphModel, SpanModel } from './models';
import type { PrayerBase } from './PrayerBase';
import { findDocument } from './registry';

/** The text with the niqqud and cantillation marks removed, for comparing. */
export const plain = (s: string) => s.replace(/[\u0591-\u05C7]/g, '');

export interface PlainParagraph {
    readonly section: string;
    readonly title: string;
    /** Without niqqud. */
    readonly text: string;
    readonly isCollapsible?: boolean;
    readonly isExpanded?: boolean;
    readonly isSilentOnly?: boolean;
    readonly part?: ParagraphPart;
}

/**
 * Generates `textName` (with its text `parameter`, if it takes one) in `nusach` for `now`, and returns its paragraphs
 * as plain text. A notice the document ends with (as on fast days) is ignored, since the content is built by then.
 */
export async function generatePlain(
    textName: string,
    nusach: Nusach,
    now: Date,
    inIsrael = true,
    parameter?: string,
    gender = Gender.Both,
): Promise<PlainParagraph[]> {
    return toPlain(await generateDocument(textName, nusach, now, { inIsrael, parameter, gender }));
}

export interface GenerateOptions {
    readonly inIsrael?: boolean;
    readonly parameter?: string;
    readonly gender?: Gender;
    readonly isInMourningHouse?: boolean;
    readonly purimDays?: PurimDays;
}

/** Generates the document itself (see `generatePlain`). */
export async function generateDocument(
    textName: string,
    nusach: Nusach,
    now: Date,
    { inIsrael = true, parameter, gender = Gender.Both, isInMourningHouse = false, purimDays }: GenerateOptions = {},
): Promise<TextDocument> {
    const ctx = new ContentContext(
        {
            PrayersSfard,
            PrayersAshkenaz,
            PrayersEdotMizrach,
            PrayersBaladi,
            Psalms,
            torah: { Genesis, Exodus, Leviticus, Numbers, Deuteronomy },
            slichot: Slichot,
            kinnot: Kinnot,
            eicha: Lamentations,
        },
        {
            nusach,
            gender,
            isInMourningHouse,
            purimDays,
            isInIsrael: inIsrael,
            showVeanenu: false,
            now,
            nightChatzot: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 40),
            isLocationActive: true,
            hasLocation: true,
            requestCamera: async () => true,
            logger: new DummyLogger(),
        },
    );
    const entry = findDocument(textName, nusach);
    if (!entry) {
        throw new Error(`No ${textName} for ${Nusach[nusach]}.`);
    }
    const document = entry.create(ctx, parameter) as PrayerBase<SpanModel | ParagraphModel>;

    try {
        await document.create(new DayJewishInfo(createJewishCalendar(now, inIsrael)));
    } catch (error) {
        if (!(error instanceof NotificationException)) {
            throw error;
        }
    }

    return document.toTextDocument();
}

export function toPlain(document: TextDocument): PlainParagraph[] {
    return document.sections.flatMap((section) =>
        section.paragraphs.map((p) => ({
            section: section.title ?? '',
            title: p.title ?? '',
            text: plain(isTextContent(p.content) ? p.content.map((run) => run.text).join('') : ''),
            isCollapsible: p.isCollapsible,
            isExpanded: p.isExpanded,
            isSilentOnly: p.isSilentOnly,
            part: p.part,
        })),
    );
}
