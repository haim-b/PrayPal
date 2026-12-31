/** The praying modes and a mourner's house (issue #70). */
import { describe, expect, it } from 'vitest';
import { Nusach, PrayingMode, type TextDocument } from '@praypal/contracts';
import { applyPrayingMode } from './praying-mode';
import { generateDocument, toPlain } from './test-documents';

const DAYS = {
    /** 18 November 2025. */
    tuesday: new Date(2025, 10, 18, 12),
    monday: new Date(2025, 10, 17, 12),
    /** 21 November 2025, 1 Kislev. */
    roshChodesh: new Date(2025, 10, 21, 12),
    /** 10 Tevet. */
    fast: new Date(2025, 11, 30, 12),
    chanukah: new Date(2025, 11, 16, 12),
    /** Monday, 7 Tishrei. */
    aseretYemeiTeshuva: new Date(2025, 8, 29, 12),
    /** Chol HaMoed Sukkot. */
    cholHamoed: new Date(2025, 9, 9, 12),
};
type Day = keyof typeof DAYS;
const NUSACHS = [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi];
const PRAYERS = ['Shacharit', 'Mincha', 'Arvit'];
const { Regular, Chazan, Alone } = PrayingMode;

const show = (document: TextDocument, mode: PrayingMode) => toPlain(applyPrayingMode(document, mode));
const textOf = (paragraphs: readonly { text: string }[]) => paragraphs.map((p) => p.text).join('\n');
const squeeze = (text: string) => text.replace(/\s+/g, '');
const KADISH = 'יתגדל ויתקדש';
const REPETITION = 'חזרת הש״ץ';

for (const nusach of NUSACHS) {
    describe(`praying modes in ${Nusach[nusach]}`, () => {
        for (const day of Object.keys(DAYS) as Day[]) {
            for (const prayer of PRAYERS) {
                it(`${prayer}, ${day}`, async () => {
                    const document = await generateDocument(prayer, nusach, DAYS[day]);
                    const full = toPlain(document);
                    const [regular, chazan, alone] = [Regular, Chazan, Alone].map((mode) => show(document, mode));

                    // Regular: the same text, with every Kadish closed.
                    expect(squeeze(textOf(regular))).toBe(squeeze(textOf(full)));
                    const kadishim = regular.filter((p) => p.text.includes(KADISH));
                    expect(kadishim.length).toBeGreaterThan(0);
                    for (const p of kadishim) {
                        expect([p.isCollapsible, p.isExpanded, p.title]).toEqual([true, false, expect.stringContaining('קדיש')]);
                    }
                    expect(regular.filter((p) => p.part !== 'kadish')).toEqual(full.filter((p) => p.part !== 'kadish'));

                    // Only the Kadish Yatom keeps a heading; the other Kadishim's titles are on their panels.
                    for (const mode of [Regular, Chazan]) {
                        for (const section of applyPrayingMode(document, mode).sections) {
                            const isPanelTitle = ['חצי קדיש', 'קדיש שלם', 'קדיש דרבנן'].includes(section.title ?? '');
                            expect(!!section.isTitleInPanel, section.title).toBe(isPanelTitle);
                            if (isPanelTitle) {
                                expect(section.paragraphs.some((p) => p.isCollapsible && p.title === section.title)).toBe(true);
                            }
                        }
                    }

                    // Chazan: the Kadishim open (except the mourners'), and each repeated Amida twice.
                    expect(chazan.filter((p) => p.text.includes(KADISH)).map((p) => p.isExpanded)).toEqual(
                        kadishim.map((p) => p.title !== 'קדיש יתום'),
                    );
                    const repeated = [...new Set(full.filter((p) => p.isSilentOnly).map((p) => p.section))];
                    expect(repeated).toHaveLength(prayer === 'Arvit' ? 0 : prayer === 'Shacharit' && (day === 'roshChodesh' || day === 'cholHamoed') ? 2 : 1);
                    for (const title of repeated) {
                        const silent = chazan.filter((p) => p.section === title);
                        const repetition = chazan.filter((p) => p.section === `${title} – ${REPETITION}`);
                        expect(silent.some((p) => p.part)).toBe(false);
                        expect(squeeze(textOf(repetition))).toBe(squeeze(textOf(full.filter((p) => p.section === title && !p.isSilentOnly))));
                        const byPart = (part: string) => repetition.filter((p) => p.part === part && p.isCollapsible).map((p) => p.isExpanded);
                        expect(byPart('repetition').every((isOpen) => isOpen)).toBe(true);
                        expect(byPart('congregation')).toEqual([false]);
                    }
                    expect(chazan.some((p) => p.isSilentOnly)).toBe(false);

                    // Alone: nothing that needs a minyan.
                    const text = textOf(alone);
                    expect(text).not.toContain(KADISH);
                    expect(text).not.toMatch(/ברכו את יי המב/);
                    expect(text).not.toMatch(/העולה|העולים/);
                    expect(alone.map((p) => p.title)).not.toContain('מודים דרבנן');
                    expect(alone.some((p) => ['kadish', 'repetition', 'congregation'].includes(p.part ?? '') || p.isSilentOnly)).toBe(false);
                    expect(alone.map((p) => p.section).filter((s) => /קדיש|ספר תורה|חזרת/.test(s))).toEqual([]);
                    expect(alone.filter((p) => p.text === '')).toEqual(full.filter((p) => p.text === ''));

                    const reading = alone.filter((p) => p.part === 'torahReading');
                    expect(reading).toHaveLength(full.some((p) => p.part === 'torahReading') ? 1 : 0);
                    for (const p of reading) {
                        expect([p.section, p.title, p.isCollapsible, p.isExpanded]).toEqual(['קריאת התורה', 'קריאת התורה', true, false]);
                    }

                    // The individual's own Amida is whole.
                    for (const p of full.filter((item) => item.isSilentOnly)) {
                        expect(text).toContain(p.text);
                    }
                });
            }
        }

        it('shows the 13 Midot alone with a note', async () => {
            const document = await generateDocument('Shacharit', nusach, DAYS.monday);
            const midot = show(document, Alone).filter((p) => p.part === 'midot');
            expect(midot.length).toBeGreaterThan(0);
            midot.forEach((p) => expect(p.text).toMatch(/^ביחיד קוראים/));
            expect(textOf(show(document, Regular))).not.toContain('ביחיד קוראים');
        });

        it("has no Tachanun in a mourner's house", async () => {
            for (const day of ['tuesday', 'monday', 'aseretYemeiTeshuva', 'fast'] as const) {
                for (const prayer of ['Shacharit', 'Mincha']) {
                    const usual = toPlain(await generateDocument(prayer, nusach, DAYS[day]));
                    const mourning = toPlain(await generateDocument(prayer, nusach, DAYS[day], { isInMourningHouse: true }));
                    const sections = (paragraphs: typeof usual) => new Set(paragraphs.map((p) => p.section));

                    expect(sections(usual)).toContain('סדר תחנון');
                    expect(sections(mourning)).not.toContain('סדר תחנון');
                    expect(textOf(mourning)).not.toContain('יענך יי ביום צרה');
                    expect(textOf(mourning)).not.toContain('אך לא בבית האבל');
                    expect(textOf(mourning).includes('אבינו מלכנו חטאנו')).toBe(textOf(usual).includes('אבינו מלכנו חטאנו'));

                    // The Kadish after the Amida comes after Avinu Malkenu, when it's said.
                    if (sections(mourning).has('אבינו מלכנו')) {
                        const amida = mourning.filter((p) => p.section === 'תפילת שמונה עשרה');
                        expect(amida.some((p) => p.part === 'kadish')).toBe(false);
                    }

                    // A fast's Slichot stay.
                    const slichot = (paragraphs: typeof usual) => paragraphs.filter((p) => p.section.includes('סליחות')).map((p) => p.text);
                    expect(slichot(mourning)).toEqual(slichot(usual));
                    if (day === 'fast' && prayer === 'Shacharit' && (nusach === Nusach.Sfard || nusach === Nusach.Ashkenaz)) {
                        expect(slichot(usual).length).toBeGreaterThan(0);
                    }

                    if (prayer === 'Shacharit') {
                        const psalm = mourning.filter((p) => p.title === 'בבית האבל');
                        expect(psalm.map((p) => [p.isExpanded, p.text.includes('שמעו זאת כל העמים')])).toEqual([[true, true]]);
                        expect(usual.filter((p) => p.title === 'בבית האבל').map((p) => p.isExpanded)).toEqual([false]);
                    }
                }
            }
        });

        it("has Rosh Chodesh's Hallel closed with a note in a mourner's house, and Chanukah's as usual", async () => {
            const hallel = async (day: Day) =>
                show(await generateDocument('Shacharit', nusach, DAYS[day], { isInMourningHouse: true }), Regular).filter(
                    (p) => p.section === 'הלל' && p.part !== 'kadish',
                );
            const roshChodesh = await hallel('roshChodesh');
            expect(roshChodesh).toHaveLength(1);
            expect([roshChodesh[0].isCollapsible, roshChodesh[0].isExpanded]).toEqual([true, false]);
            expect(roshChodesh[0].text).toMatch(/^רבים אינם אומרים/);
            expect((await hallel('chanukah')).length).toBeGreaterThan(5);
        });

        it("doesn't change other texts in a mourner's house", async () => {
            for (const name of ['BirkatHamazon', 'BedtimeShma']) {
                expect(await generateDocument(name, nusach, DAYS.tuesday, { isInMourningHouse: true })).toEqual(
                    await generateDocument(name, nusach, DAYS.tuesday),
                );
            }
        });
    });
}

it("starts Kdusha DeSidra from ואתה קדוש in a mourner's house, where the nusach's text says so", async () => {
    for (const nusach of [Nusach.EdotMizrach, Nusach.Baladi]) {
        const text = textOf(toPlain(await generateDocument('Shacharit', nusach, DAYS.tuesday, { isInMourningHouse: true })));
        expect(text).not.toContain('ובא לציון גואל');
        expect(text).toMatch(/ואתה קדוש\.? יושב/);
    }
});

it("has Psalm 16 in a mourner's house on days without Tachanun, in Sfard and Ashkenaz", async () => {
    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz]) {
        const paragraphs = toPlain(await generateDocument('Shacharit', nusach, DAYS.chanukah, { isInMourningHouse: true }));
        expect(paragraphs.find((p) => p.title === 'בבית האבל')!.text).toContain('מכתם לדוד');
    }
});

it("keeps Baladi's own line in place of Barchu alone", async () => {
    for (const prayer of ['Shacharit', 'Arvit']) {
        const text = textOf(show(await generateDocument(prayer, Nusach.Baladi, DAYS.tuesday), Alone));
        expect(text).toContain('ברכי נפשי את יי המבורך');
        expect(text).not.toContain('שליח הציבור חוזר');
    }
});
