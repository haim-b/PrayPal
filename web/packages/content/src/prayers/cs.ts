/** Small helpers that behave like the .NET APIs the C# content code used, so the port can stay 1:1. */

/** `Environment.NewLine` on Android/iOS. (The golden tests compare with line endings normalized.) */
export const NEW_LINE = '\n';

export class FormatException extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'FormatException';
    }
}

/**
 * `string.Format(format, args)`: `{0}`, `{1}`... are replaced, `{{`/`}}` are literal braces,
 * a null argument becomes an empty string, and a missing argument or a stray brace throws.
 * Alignment and format specifiers aren't used by the texts and aren't supported.
 */
export function csFormat(format: string, ...args: unknown[]): string {
    if (format === null || format === undefined) {
        throw new Error('format is null');
    }

    let result = '';

    for (let i = 0; i < format.length; i++) {
        const ch = format[i];

        if (ch === '{') {
            if (format[i + 1] === '{') {
                result += '{';
                i++;
                continue;
            }

            const end = format.indexOf('}', i);
            if (end < 0) {
                throw new FormatException('Input string was not in a correct format.');
            }

            const spec = format.slice(i + 1, end);
            if (!/^\s*\d+\s*$/.test(spec)) {
                throw new FormatException(`Unsupported format item: {${spec}}`);
            }

            const index = Number(spec);
            if (index >= args.length) {
                throw new FormatException('Index (zero based) must be greater than or equal to zero and less than the size of the argument list.');
            }

            const arg = args[index];
            result += arg === null || arg === undefined ? '' : String(arg);
            i = end;
        } else if (ch === '}') {
            if (format[i + 1] === '}') {
                result += '}';
                i++;
                continue;
            }
            throw new FormatException('Input string was not in a correct format.');
        } else {
            result += ch;
        }
    }

    return result;
}

/**
 * The C# library's HebrewDateFormatter wrote the geresh and gershayim as ASCII ' and ";
 * kosher-zmanim uses the Hebrew characters ׳ and ״. This converts to the old form.
 */
export function legacyGeresh(value: string): string {
    return value.replace(/׳/g, "'").replace(/״/g, '"');
}

export function isNullOrEmpty(value: string | null | undefined): value is null | undefined | '' {
    return value === null || value === undefined || value === '';
}

/** `string.Substring(start, length)`, which throws when out of range. */
export function substring(value: string, start: number, length?: number): string {
    const end = length === undefined ? value.length : start + length;
    if (start < 0 || start > value.length || end > value.length || end < start) {
        throw new RangeError(`Substring(${start}, ${length}) is out of range for a string of length ${value.length}.`);
    }
    return value.substring(start, end);
}

/** System.DayOfWeek. */
export enum DayOfWeek {
    Sunday = 0,
    Monday = 1,
    Tuesday = 2,
    Wednesday = 3,
    Thursday = 4,
    Friday = 5,
    Saturday = 6,
}
