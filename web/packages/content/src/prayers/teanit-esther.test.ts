/** Regression for issue #52: on Taanit Esther, Shacharit and Mincha have the fast's Torah reading and Aneinu. */
import { describe, expect, it } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { isTextContent, NotificationException, Nusach } from '@praypal/contracts';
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
import { ContentContext } from './context';
import type { ParagraphModel, SpanModel } from './models';
import type { PrayerBase } from './PrayerBase';
import { findDocument } from './registry';

/** The text with the niqqud and cantillation marks removed. */
const plain = (s: string) => s.replace(/[֑-ׇ]/g, '');

async function paragraphs(textName: string, nusach: Nusach, now: Date): Promise<{ title: string; text: string }[]> {
    const ctx = new ContentContext(
        {
            PrayersSfard,
            PrayersAshkenaz,
            PrayersEdotMizrach,
            PrayersBaladi,
            Psalms,
            torah: { Genesis, Exodus, Leviticus, Numbers, Deuteronomy },
        },
        {
            nusach,
            isInIsrael: true,
            showVeanenu: false,
            now,
            nightChatzot: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 40),
            isLocationActive: true,
            hasLocation: true,
            requestCamera: async () => true,
            logger: new DummyLogger(),
        },
    );
    const document = findDocument(textName, nusach)!.create(ctx) as PrayerBase<SpanModel | ParagraphModel>;

    try {
        await document.create(new DayJewishInfo(createJewishCalendar(now, true)));
    } catch (error) {
        // Fast days end with a "may not be fully handled" notice, after the content is built.
        if (!(error instanceof NotificationException)) {
            throw error;
        }
    }

    return document.toTextDocument().sections.flatMap((section) =>
        section.paragraphs.map((p) => ({
            title: p.title ?? '',
            text: plain(isTextContent(p.content) ? p.content.map((run) => run.text).join('') : ''),
        })),
    );
}

describe('Taanit Esther', () => {
    const cases = [
        { name: 'on 13 Adar (the reported day)', day: new Date(2021, 1, 25) },
        { name: 'moved to Thursday 11 Adar', day: new Date(2024, 2, 21) },
    ];
    const prayers: [string, Nusach, number][] = [
        ['Shacharit', Nusach.EdotMizrach, 8],
        ['Shacharit', Nusach.Sfard, 8],
        ['Mincha', Nusach.Sfard, 15],
        ['Mincha', Nusach.EdotMizrach, 15],
    ];

    for (const { name, day } of cases) {
        for (const [textName, nusach, hour] of prayers) {
            it(`has the fast's reading and Aneinu in ${textName} ${Nusach[nusach]} ${name}`, async () => {
                const now = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
                const all = await paragraphs(textName, nusach, now);

                const cohen = all.find((p) => p.title === 'כהן');
                expect(cohen?.text.startsWith('ויחל משה')).toBe(true);

                const aneinu = all.filter((p) => p.text.startsWith('עננו'));
                expect(aneinu.length).toBe(textName === 'Mincha' ? 2 : 1); // Mincha: also in the silent prayer.
            });
        }
    }
});
