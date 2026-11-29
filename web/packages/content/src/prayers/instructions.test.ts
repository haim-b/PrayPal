/** Issue #29: the instructions are marked in the texts, and the documents give them as instruction runs. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import AppResources from '../texts/AppResources.json';
import Kinnot from '../texts/Kinnot.json';
import PrayersAshkenaz from '../texts/PrayersAshkenaz.json';
import PrayersBaladi from '../texts/PrayersBaladi.json';
import PrayersEdotMizrach from '../texts/PrayersEdotMizrach.json';
import PrayersSfard from '../texts/PrayersSfard.json';
import Slichot from '../texts/Slichot.json';
import { INSTRUCTION_MARK, instruction, instructionParts } from './instructions';
import { ParagraphModel, RunModel } from './models';
import { generatePlain } from './test-documents';
import { toParagraph } from './to-text-document';

const TEXTS: Record<string, Record<string, string>> = {
    AppResources,
    Kinnot,
    PrayersAshkenaz,
    PrayersBaladi,
    PrayersEdotMizrach,
    PrayersSfard,
    Slichot,
};

describe('instructions', () => {
    it('are split from the text without their marks', () => {
        expect(instructionParts('~שלוש פעמים:~ בָּרוּךְ ~(אמן)~')).toEqual([
            { text: 'שלוש פעמים:', isInstruction: true },
            { text: ' בָּרוּךְ ', isInstruction: false },
            { text: '(אמן)', isInstruction: true },
        ]);
        expect(instructionParts('בָּרוּךְ')).toEqual([{ text: 'בָּרוּךְ', isInstruction: false }]);
    });

    it('are instruction runs in a document', () => {
        const paragraph = toParagraph(
            new ParagraphModel(null, new RunModel(instruction('גברים אומרים:') + '\nבָּרוּךְ', true)),
        );
        expect(paragraph.content).toEqual([
            { text: 'גברים אומרים:', isHighlighted: true, isBold: false, isInstruction: true },
            { text: '\nבָּרוּךְ', isHighlighted: true, isBold: false },
        ]);
    });

    it('are marked in pairs in every text', () => {
        for (const [name, texts] of Object.entries(TEXTS)) {
            for (const [key, text] of Object.entries(texts)) {
                const marks = text.split(INSTRUCTION_MARK).length - 1;
                expect(marks % 2, `${name}.${key}`).toBe(0);
                expect(text, `${name}.${key}`).not.toContain(INSTRUCTION_MARK + INSTRUCTION_MARK);
            }
        }
    });

    it('are marked in the prayers', () => {
        expect(PrayersSfard.BirkotHashachar1).toContain('~גברים אומרים:~');
        expect(PrayersSfard.HaziKadish).toContain('~(עונים: אמן)~');
        expect(PrayersSfard.BirkatCohanim).toContain('~עונים:~ אָמֵן');
    });

    for (const nusach of [Nusach.Sfard, Nusach.Ashkenaz, Nusach.EdotMizrach, Nusach.Baladi]) {
        it(`leave no marks in the documents (${Nusach[nusach]})`, async () => {
            for (const textName of ['Shacharit', 'Mincha', 'Arvit']) {
                const paragraphs = await generatePlain(textName, nusach, new Date(2026, 10, 30, 9));
                expect(
                    paragraphs.filter((p) => p.text.includes(INSTRUCTION_MARK) || p.title.includes(INSTRUCTION_MARK)),
                ).toEqual([]);
            }
        });
    }
});
