/** The men's or women's wording of a text that has both (issue #67), found by the instructions that mark them. */
import { Gender } from '@praypal/contracts';

/** "מוֹדֶה ~(לנקבה:~ מוֹדָה)": the man's word, then the woman's. */
const WORDS = /([^\s~]+) ~\((?:לנקבה|האשה אומרת):~ ([^\s)]+)\)/g;

/** The men's blessings, then the women's, each under its instruction, up to a blank line or the text's end. */
const BLOCKS = /(?:(\n)\n)?~גברים אומרים:~\n([\s\S]*?)\n\n~נשים אומרות:~\n([\s\S]*?)(?:(\n)\n|\n?$)/g;

export function genderText(text: string, gender: Gender): string {
    if (gender === Gender.Both) {
        return text;
    }
    const isMale = gender === Gender.Male;
    return text
        .replace(WORDS, (_match, man: string, woman: string) => (isMale ? man : woman))
        .replace(
            BLOCKS,
            // The blank lines set the two blocks apart; the one that stays goes on with the blessings around it.
            (_match, before: string | undefined, men: string, women: string, after: string | undefined) =>
                (before ?? '') + (isMale ? men : women) + (after ?? ''),
        );
}

export function genderTexts(texts: Readonly<Record<string, string>>, gender: Gender): Readonly<Record<string, string>> {
    return gender === Gender.Both
        ? texts
        : Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, genderText(text, gender)]));
}
