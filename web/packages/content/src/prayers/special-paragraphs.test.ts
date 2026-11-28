/** Special paragraphs, which the app shows with a view model: the prayer compass and the tefillin mirror. */
import { describe, expect, it } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { isTextContent, Nusach, type TextDocument } from '@praypal/contracts';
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
import { ContentContext, type PrayerEnvironment } from './context';
import type { PrayerBase } from './PrayerBase';
import type { ParagraphModel, SpanModel } from './models';
import { findDocument } from './registry';

/** A Tuesday with no Torah reading or holiday. */
const TUESDAY = new Date(2025, 10, 18, 12);

async function generate(textName: string, nusach: Nusach): Promise<TextDocument> {
    const env: PrayerEnvironment = {
        nusach,
        isInIsrael: true,
        showVeanenu: false,
        now: TUESDAY,
        nightChatzot: new Date(2025, 10, 18, 23, 40),
        isLocationActive: true,
        hasLocation: true,
        requestCamera: async () => true,
        logger: new DummyLogger(),
    };
    const ctx = new ContentContext(
        {
            PrayersSfard,
            PrayersAshkenaz,
            PrayersEdotMizrach,
            PrayersBaladi,
            Psalms,
            torah: { Genesis, Exodus, Leviticus, Numbers, Deuteronomy },
        },
        env,
    );
    const entry = findDocument(textName, nusach);
    if (!entry) {
        throw new Error(`No ${textName} for ${Nusach[nusach]}.`);
    }

    const document = entry.create(ctx) as PrayerBase<SpanModel | ParagraphModel>;
    await document.create(new DayJewishInfo(createJewishCalendar(TUESDAY, true)));
    return document.toTextDocument();
}

const allParagraphs = (document: TextDocument) => document.sections.flatMap((section) => section.paragraphs);

describe('special paragraphs', () => {
    const nusachs = [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi];

    for (const textName of ['Shacharit', 'Mincha', 'Arvit']) {
        // Every version there is (Arvit has none for Baladi).
        for (const nusach of nusachs.filter((n) => findDocument(textName, n))) {
            it(`starts ${textName} (${Nusach[nusach]}) with the prayer compass, collapsed`, async () => {
                const document = await generate(textName, nusach);
                const [first] = document.sections;

                expect(first.title).toBeUndefined();
                expect(first.paragraphs).toHaveLength(1);
                const [compass] = first.paragraphs;
                expect(compass.content).toBe('prayer-compass');
                expect(compass.title).toBe('כיוון תפילה');
                expect(compass.isCollapsible).toBe(true);
                expect(compass.isExpanded).toBe(false);
                expect(allParagraphs(document).filter((p) => p.content === 'prayer-compass')).toHaveLength(1);
            });
        }
    }

    it('places the tefillin mirror in Shacharit', async () => {
        const document = await generate('Shacharit', Nusach.Sfard);
        const mirrors = allParagraphs(document).filter((p) => p.content === 'tefillin-mirror');

        expect(mirrors).toHaveLength(1);
        expect(mirrors[0].title).toBeTruthy();
    });

    it('adds nothing to other texts', async () => {
        const document = await generate('BirkatHamazon', Nusach.Sfard);
        expect(allParagraphs(document).every((p) => isTextContent(p.content))).toBe(true);
    });
});
