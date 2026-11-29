/**
 * Marks the instructions in a prayer's text ("גברים אומרים:", "שלוש פעמים: …") with `~…~`, so the reader can style
 * them (issue #29). The marks are made here, when the texts are made, and committed with them: the app only reads
 * them (see `splitInstructions` in the content package).
 *
 * The prayers are pointed and their instructions aren't, so unpointed Hebrew in a pointed text is an instruction:
 * - a whole line ("לפני הנחת תפילין של יד אומר:", "(עד אנה)"), but not a "## title" line or a numbering ("(א)");
 * - unpointed words up to a colon ("שלוש פעמים: בָּרוּךְ…", "…וְיִשְׁמְרֶךָ. עונים: אָמֵן");
 * - a parenthesis or bracket ("(אך לא בבית האבל)", "(עונים: אמן)").
 * A text with no pointing at all (a title, a message) is left as it is.
 */

export const INSTRUCTION_MARK = '~';

/** Pointing and cantillation, but not the maqaf, the paseq or the sof pasuq. */
const POINTED = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/;
const LETTER = /[א-ת]/;
const NUMBERING = /^\([א-ת]{1,2}\)$/;
const GROUP = /\([^()\n]*\)|\[[^[\]\n]*\]/g;
/** Unpointed words ending with a colon, after the line's start, a space or an opening parenthesis. */
const COLON = /(?<=^|[\s(])(?:[^\u0591-\u05C7\s:()[\]~]+\s+)*[^\u0591-\u05C7\s:()[\]~]+:/g;

const isUnpointedHebrew = (text: string) => LETTER.test(text) && !POINTED.test(text);

/** `text` with its instructions marked. */
export function markInstructions(text: string): string {
    if (text.includes(INSTRUCTION_MARK)) {
        throw new Error(`The text already has "${INSTRUCTION_MARK}": ${text.slice(0, 80)}`);
    }
    if (!POINTED.test(text)) {
        return text;
    }
    return text
        .split('\n')
        .map(markLine)
        .join('\n')
        .replaceAll(INSTRUCTION_MARK + INSTRUCTION_MARK, '');
}

function markLine(line: string): string {
    if (line.startsWith('## ') || !LETTER.test(line)) {
        return line;
    }
    if (!POINTED.test(line)) {
        return NUMBERING.test(line.trim()) ? line : markWhole(line);
    }

    // [start, end) ranges to mark.
    const ranges: [number, number][] = [];
    for (const match of line.matchAll(GROUP)) {
        if (isUnpointedHebrew(match[0]) && !NUMBERING.test(match[0])) {
            ranges.push([match.index, match.index + match[0].length]);
        }
    }
    const isMarked = (index: number) => ranges.some(([start, end]) => index >= start && index < end);
    for (const match of line.matchAll(COLON)) {
        let start = match.index;
        let end = start + match[0].length;
        if (!LETTER.test(match[0]) || isMarked(start)) {
            continue;
        }
        // "(גם הקהל אומר:)" whole, and "(יש מוסיפים:" with its parenthesis.
        if (line[start - 1] === '(') {
            start--;
            if (line[end] === ')') {
                end++;
            }
        }
        ranges.push([start, end]);
    }

    ranges.sort((a, b) => a[0] - b[0]);
    let result = '';
    let index = 0;
    for (const [start, end] of ranges) {
        result += line.slice(index, start) + INSTRUCTION_MARK + line.slice(start, end) + INSTRUCTION_MARK;
        index = end;
    }
    return result + line.slice(index);
}

/** The whole line, but its edge spaces and its "{0}" placeholders. */
function markWhole(line: string): string {
    return line
        .split(/(\{\d+\})/)
        .map((part) =>
            /^\{\d+\}$/.test(part) || !part.trim()
                ? part
                : part.replace(/^(\s*)(.*?)(\s*)$/s, `$1${INSTRUCTION_MARK}$2${INSTRUCTION_MARK}$3`),
        )
        .join('');
}
