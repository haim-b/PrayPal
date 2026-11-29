/**
 * Golden tests: the TypeScript port must generate exactly what the Xamarin app generated.
 * The expected files come from Tests/PrayPal.GoldenExporter (`npm run golden`, needs the .NET SDK).
 * Line endings are normalized on both sides; everything else must match.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Logger } from 'logger-interface';
import { NotificationException, Nusach } from '@praypal/contracts';
import { createJewishCalendar } from '../day/calendar';
import { DayJewishInfo } from '../day/DayJewishInfo';
import { ContentContext, type ContentTexts, type PrayerEnvironment } from './context';
import { withoutInstructionMarks } from './instructions';
import { ParagraphModel, SpanModel, SpecialControlModel } from './models';
import type { PrayerBase } from './PrayerBase';
import { documentRegistry } from './registry';
import { slichotFast } from './shacharit';

const here = fileURLToPath(new URL('.', import.meta.url));
const goldenDir = resolve(here, '../../golden');
const textsDir = resolve(here, '../texts');

interface GoldenParagraph {
    title: string | null;
    subTitle: string | null;
    isCollapsible: boolean;
    isExpanded: boolean;
    isLtr: boolean;
    isTextStretched: boolean;
    special: string | null;
    runs: [string, boolean, boolean][];
}

interface GoldenDocument {
    title: string | null;
    hasGroups: boolean;
    useCompactZoomedOutItems: boolean;
    sections: { title: string | null; shortTitle: string | null; paragraphs: number[] }[];
    notification: string | null;
    error: string | null;
    loggedErrors: number;
    showVeanenuAfter: boolean;
}

interface GoldenFile {
    textName: string;
    nusach: keyof typeof Nusach;
    className: string;
    parameter: string | null;
    now: string;
    nightChatzot: string;
    cases: [string, boolean, boolean, number][];
    documents: GoldenDocument[];
    paragraphs: GoldenParagraph[];
}

const normalize = (s: string | null | undefined): string | null => (s === null || s === undefined ? null : s.replace(/\r\n?/g, '\n'));

function readJson<T>(path: string): T {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function parseLocal(value: string): Date {
    const [date, time = '00:00:00'] = value.split('T');
    const [y, m, d] = date.split('-').map(Number);
    const [h, mi, s] = time.split(':').map(Number);
    return new Date(y, m - 1, d, h, mi, s);
}

function loadTexts(): ContentTexts {
    const read = (name: string) => readJson<Record<string, string>>(join(textsDir, `${name}.json`));
    return {
        PrayersSfard: read('PrayersSfard'),
        PrayersAshkenaz: read('PrayersAshkenaz'),
        PrayersEdotMizrach: read('PrayersEdotMizrach'),
        PrayersBaladi: read('PrayersBaladi'),
        Psalms: read('Psalms'),
        torah: {
            Genesis: read('Genesis'),
            Exodus: read('Exodus'),
            Leviticus: read('Leviticus'),
            Numbers: read('Numbers'),
            Deuteronomy: read('Deuteronomy'),
        },
        slichot: read('Slichot'),
        kinnot: read('Kinnot'),
        eicha: read('Lamentations'),
    };
}

function expandParagraph(p: GoldenParagraph) {
    return {
        title: normalize(p.title),
        subTitle: normalize(p.subTitle),
        isCollapsible: p.isCollapsible,
        isExpanded: p.isExpanded,
        isLtr: p.isLtr,
        isTextStretched: p.isTextStretched,
        special: p.special,
        runs: p.runs.map(([text, h, b]) => [normalize(text), h, b]),
    };
}

function actualParagraph(p: ParagraphModel) {
    return {
        title: normalize(p.title),
        subTitle: normalize(p.subTitle),
        isCollapsible: p.isCollapsible,
        isExpanded: p.isExpanded,
        isLtr: p.isLtr,
        isTextStretched: p.isTextStretched,
        special: p instanceof SpecialControlModel ? p.special : null,
        runs: p.content.map((r) => [normalize(withoutInstructionMarks(r.text)), r.isHighlighted, r.isBold]),
    };
}

function expectedDocument(golden: GoldenFile, doc: GoldenDocument) {
    return {
        title: normalize(doc.title),
        hasGroups: doc.hasGroups,
        useCompactZoomedOutItems: doc.useCompactZoomedOutItems,
        sections: doc.sections.map((s) => ({
            title: normalize(s.title),
            shortTitle: normalize(s.shortTitle),
            paragraphs: s.paragraphs.map((i) => expandParagraph(golden.paragraphs[i])),
        })),
        notification: normalize(doc.notification),
        failed: doc.error !== null,
        loggedErrors: doc.loggedErrors,
        showVeanenuAfter: doc.showVeanenuAfter,
    };
}

async function actualDocument(golden: GoldenFile, texts: ContentTexts, date: string, inIsrael: boolean, showVeanenu: boolean) {
    const entry = documentRegistry.find((d) => d.className === golden.className);
    if (!entry) {
        throw new Error(`No TypeScript document for ${golden.className}.`);
    }

    let loggedErrors = 0;
    const logger: Logger = {
        debug: () => {},
        info: () => {},
        warn: () => {},
        error: () => {
            loggedErrors++;
        },
    };

    const env: PrayerEnvironment = {
        nusach: Nusach[golden.nusach],
        isInIsrael: inIsrael,
        showVeanenu,
        now: parseLocal(golden.now),
        nightChatzot: parseLocal(golden.nightChatzot),
        isLocationActive: true,
        hasLocation: true,
        requestCamera: async () => true,
        logger,
    };

    const ctx = new ContentContext(texts, env);
    const day = new DayJewishInfo(createJewishCalendar(parseLocal(date + 'T12:00:00'), inIsrael));

    let notification: string | null = null;
    let failed = false;
    let doc: PrayerBase<SpanModel | ParagraphModel> | undefined;

    try {
        doc = entry.create(ctx, golden.parameter ?? undefined) as PrayerBase<SpanModel | ParagraphModel>;
        await doc.create(day);
    } catch (error) {
        if (error instanceof NotificationException) {
            notification = error.message;
        } else {
            failed = true;
        }
    }

    const items = doc?.Items ?? [];
    const sections = doc?.hasGroups
        ? (items as SpanModel[]).map((s) => ({
              title: normalize(s.title),
              shortTitle: normalize(s.shortTitle),
              paragraphs: s.paragraphs.map(actualParagraph),
          }))
        : [{ title: null, shortTitle: null, paragraphs: (items as ParagraphModel[]).map(actualParagraph) }];

    return {
        title: normalize(doc?.title),
        hasGroups: doc?.hasGroups ?? false,
        useCompactZoomedOutItems: doc?.useCompactZoomedOutItems ?? false,
        sections,
        notification: normalize(notification),
        failed,
        loggedErrors,
        showVeanenuAfter: env.showVeanenu,
    };
}

/** The first difference between two values, as a path and both sides (shortened). */
function firstDifference(expected: unknown, actual: unknown, path = ''): string | undefined {
    if (typeof expected !== typeof actual || expected === null || actual === null || typeof expected !== 'object') {
        if (expected === actual) {
            return undefined;
        }
        const show = (v: unknown) => {
            const s = JSON.stringify(v) ?? String(v);
            return s.length > 300 ? s.slice(0, 300) + '…' : s;
        };
        return `${path || '(root)'}: expected ${show(expected)} but got ${show(actual)}`;
    }

    if (Array.isArray(expected) || Array.isArray(actual)) {
        const a = expected as unknown[];
        const b = actual as unknown[];
        for (let i = 0; i < Math.min(a.length, b.length); i++) {
            const d = firstDifference(a[i], b[i], `${path}[${i}]`);
            if (d) {
                return d;
            }
        }
        if (a.length !== b.length) {
            return `${path}: expected ${a.length} items but got ${b.length}`;
        }
        return undefined;
    }

    const keys = new Set([...Object.keys(expected as object), ...Object.keys(actual as object)]);
    for (const key of keys) {
        const d = firstDifference((expected as Record<string, unknown>)[key], (actual as Record<string, unknown>)[key], `${path}.${key}`);
        if (d) {
            return d;
        }
    }
    return undefined;
}

const hasGolden = existsSync(join(goldenDir, 'documents'));

/**
 * Cases where the port fixes a Xamarin bug, so the golden output is knowingly wrong.
 * Remove an entry once the C# app is fixed too and the golden files are exported again.
 */
type ExpectedDocument = ReturnType<typeof expectedDocument>;

interface KnownFix {
    /** The GitHub issue, if there is one. */
    issue?: number;
    description: string;
    applies: (golden: GoldenFile, date: string, inIsrael: boolean) => boolean;
    /** Corrects the expected document. Without it, the case is skipped. */
    patch?: (expected: ExpectedDocument, texts: ContentTexts, date: string, inIsrael: boolean) => void;
}

const knownFixes: KnownFix[] = [
    {
        issue: 22,
        description: "Baladi's own Tfilat HaDerech and Chanukah candles, from the Tiklal (the Xamarin app used other nusachs')",
        applies: (golden) => golden.nusach === 'Baladi' && (golden.textName === 'TfilatHaDerech' || golden.textName === 'HannukahCandles'),
    },
    {
        issue: 47,
        description: "ברוך ה' לעולם in Arvit Ashkenaz abroad",
        applies: (golden, _date, inIsrael) => golden.className === 'ArvitAshkenaz' && !inIsrael,
    },
    {
        issue: 39,
        description: 'Slichot on the fasts in Shacharit Sfard and Ashkenaz (the Xamarin app had none)',
        applies: (golden, date, inIsrael) => {
            const day = new DayJewishInfo(createJewishCalendar(parseLocal(date + 'T12:00:00'), inIsrael));
            return (golden.className === 'ShacharitSfard' || golden.className === 'ShacharitAshkenaz') && slichotFast(day.yomTov) !== undefined;
        },
    },
    {
        issue: 38,
        description: "Kinnot on Tisha B'Av in Arvit and Shacharit (the Xamarin app had none)",
        applies: (golden, date, inIsrael) => {
            const day = new DayJewishInfo(createJewishCalendar(parseLocal(date + 'T12:00:00'), inIsrael));
            return /^(Arvit|Shacharit)(Sfard|Ashkenaz|EdotHaMizrach|Baladi)$/.test(golden.className) && day.isTishaBeav;
        },
    },
    {
        issue: 54,
        description: 'The Torah reading on Rosh Chodesh Tevet',
        applies: (golden, date, inIsrael) => {
            const jc = createJewishCalendar(parseLocal(date + 'T12:00:00'), inIsrael);
            return golden.className.startsWith('Shacharit') && jc.isRoshChodesh() && jc.isChanukah();
        },
    },
    {
        description: 'The Baladi third blessing for an individual had a literal {0} instead of האל / המלך',
        applies: (golden) => golden.className === 'ShacharitBaladi' || golden.className === 'MinchaBaladi',
        patch: (expected, texts, date, inIsrael) => {
            const day = new DayJewishInfo(createJewishCalendar(parseLocal(date + 'T12:00:00'), inIsrael));
            const key = day.aseretYameyTshuva ? 'SE03Hamelech' : 'SE03Hael';
            // Baladi takes the word from the Sfard texts.
            const word = texts.PrayersBaladi[key] ?? texts.PrayersSfard[key];
            let patched = 0;

            for (const section of expected.sections) {
                for (const p of section.paragraphs) {
                    const text = p.runs.map(([t]) => t ?? '').join('');
                    if (!text.includes('{0}')) {
                        continue;
                    }
                    const [before, after] = text.split('{0}');
                    p.runs = [
                        [before, false, false],
                        [word, day.aseretYameyTshuva, false],
                        [after, false, false],
                    ];
                    patched++;
                }
            }

            if (patched !== 1) {
                throw new Error(`Expected one {0} to patch, found ${patched}.`);
            }
        },
    },
];

/**
 * Texts replaced on purpose, by resource: Baladi's from the Tiklal (issue #22), where the C# app had copies of the
 * Edot HaMizrach texts.
 */
const REPLACED_TEXTS: Readonly<Record<string, readonly string[]>> = {
    PrayersBaladi: [
        'BeforeBirkatHamazon',
        'Zimmun',
        ...[1, 2, 3, 4, 5, 6, 7, 8, 10].map((n) => `BirkatHamazon_P${n}`),
        'BedtimeShma2',
        'TfilatHaderech',
        'HanerotHalalu',
    ],
};

describe.skipIf(!hasGolden)('golden: resource texts match the C# resources', () => {
    const resourcesDir = join(goldenDir, 'resources');
    const names = hasGolden && existsSync(resourcesDir) ? readdirSync(resourcesDir).map((f) => f.replace(/\.json$/, '')) : [];

    for (const name of names.filter((n) => existsSync(join(textsDir, `${n}.json`)))) {
        it(name, () => {
            const expected = readJson<Record<string, string>>(join(resourcesDir, `${name}.json`));
            const actual = readJson<Record<string, string>>(join(textsDir, `${name}.json`));
            // The texts here have their instructions marked (issue #29); the C# ones don't. Texts the C# app didn't
            // have (such as Kiddush Levanah's, issue #58), and those replaced on purpose, are left out.
            const replaced = REPLACED_TEXTS[name] ?? [];
            const norm = (o: Record<string, string>) =>
                Object.fromEntries(
                    Object.entries(o)
                        .filter(([k]) => k in expected && !replaced.includes(k))
                        .map(([k, v]) => [k, normalize(withoutInstructionMarks(v))]),
                );
            expect(norm(actual)).toEqual(norm(expected));
        });
    }
});

describe.skipIf(!hasGolden)('golden: documents match the C# app', () => {
    const texts = hasGolden ? loadTexts() : (undefined as unknown as ContentTexts);
    const files: string[] = [];

    if (hasGolden) {
        for (const nusach of readdirSync(join(goldenDir, 'documents'))) {
            for (const file of readdirSync(join(goldenDir, 'documents', nusach))) {
                files.push(join(goldenDir, 'documents', nusach, file));
            }
        }
    }

    for (const file of files) {
        const label = file.slice(join(goldenDir, 'documents').length + 1);

        it(label, async () => {
            const golden = readJson<GoldenFile>(file);
            const failures: string[] = [];

            for (const [date, inIsrael, showVeanenu, docIndex] of golden.cases) {
                const fixes = knownFixes.filter((fix) => fix.applies(golden, date, inIsrael));
                if (fixes.some((fix) => !fix.patch)) {
                    continue;
                }

                const expected = expectedDocument(golden, golden.documents[docIndex]);
                for (const fix of fixes) {
                    fix.patch?.(expected, texts, date, inIsrael);
                }
                const actual = await actualDocument(golden, texts, date, inIsrael, showVeanenu);
                const difference = firstDifference(expected, actual);

                if (difference) {
                    failures.push(`${date} inIsrael=${inIsrael} showVeanenu=${showVeanenu}: ${difference}`);
                    if (failures.length >= 5) {
                        break;
                    }
                }
            }

            expect(failures, failures.join('\n')).toEqual([]);
        }, 120_000);
    }
});
