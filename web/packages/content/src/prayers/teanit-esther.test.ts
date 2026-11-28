/** Regression for issue #52: on Taanit Esther, Shacharit and Mincha have the fast's Torah reading and Aneinu. */
import { describe, expect, it } from 'vitest';
import { Nusach } from '@praypal/contracts';
import { generatePlain } from './test-documents';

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
                const all = await generatePlain(textName, nusach, now);

                const cohen = all.find((p) => p.title === 'כהן');
                expect(cohen?.text.startsWith('ויחל משה')).toBe(true);

                // In the Amida: the Slichot have a piyut that starts with the same word.
                const aneinu = all.filter((p) => p.section === 'תפילת שמונה עשרה' && p.text.startsWith('עננו'));
                expect(aneinu.length).toBe(textName === 'Mincha' ? 2 : 1); // Mincha: also in the silent prayer.
            });
        }
    }
});
