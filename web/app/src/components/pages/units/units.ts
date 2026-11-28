/**
 * The units of the unit converter (issue #56): the measures of Chazal and today's, of length and of volume.
 *
 * Chazal's measures are fixed relative to each other (an amah is six tefachim, a se'ah 144 eggs); only their size in
 * today's units depends on the opinion followed:
 *
 * - Rav Chaim Na'eh: an etzba (finger) of 2 cm, so an amah of 48 cm; an egg of 57.6 cc, so a revi'it of 86.4 cc.
 * - The Chazon Ish: an etzba of 2.4 cm, so an amah of 57.6 cm; an egg of 100 cc, so a revi'it of 150 cc.
 */

export type UnitsOpinion = 'naeh' | 'chazonIsh';
export type UnitsCategory = 'length' | 'volume';

export interface Unit {
    readonly key: string;
    readonly title: string;
    readonly category: UnitsCategory;
    /** One of Chazal's measures, whose size depends on the opinion. */
    readonly isTraditional: boolean;
    /**
     * Its size: for Chazal's measures in the category's smallest one (etzbaot, eggs), for today's in centimeters or
     * cubic centimeters.
     */
    readonly size: number;
}

/** The smallest of Chazal's measures of each category, in today's base units (cm, cc), by opinion. */
const BASE: Readonly<Record<UnitsOpinion, Readonly<Record<UnitsCategory, number>>>> = {
    naeh: { length: 2, volume: 57.6 },
    chazonIsh: { length: 2.4, volume: 100 },
};

const AMAH = 24; // Etzbaot.
const MIL = 2000 * AMAH;

const traditional = (category: UnitsCategory, key: string, title: string, size: number): Unit => ({
    key,
    title,
    category,
    isTraditional: true,
    size,
});
const modern = (category: UnitsCategory, key: string, title: string, size: number): Unit => ({
    key,
    title,
    category,
    isTraditional: false,
    size,
});

export const UNITS: readonly Unit[] = [
    traditional('length', 'etzba', 'אצבע', 1),
    traditional('length', 'tefach', 'טפח', 4),
    traditional('length', 'zeret', 'זרת', 12),
    traditional('length', 'amah', 'אמה', AMAH),
    // A ris is 2/15 of a mil (Yoma 67a: seven and a half to the mil).
    traditional('length', 'ris', 'ריס', MIL / 7.5),
    traditional('length', 'mil', 'מיל', MIL),
    traditional('length', 'parsah', 'פרסה', 4 * MIL),
    modern('length', 'cm', 'ס״מ', 1),
    modern('length', 'm', 'מטר', 100),
    modern('length', 'km', 'ק״מ', 100_000),

    traditional('volume', 'beitzah', 'ביצה', 1),
    traditional('volume', 'reviit', 'רביעית', 1.5),
    traditional('volume', 'log', 'לוג', 6),
    traditional('volume', 'kav', 'קב', 24),
    // A tenth of an eifah: the measure of dough that is given challah.
    traditional('volume', 'issaron', 'עשרון (שיעור חלה)', 43.2),
    traditional('volume', 'seah', 'סאה', 144),
    traditional('volume', 'eifah', 'איפה', 3 * 144),
    traditional('volume', 'kor', 'כור', 30 * 144),
    traditional('volume', 'mikveh', 'מקווה (40 סאה)', 40 * 144),
    modern('volume', 'cc', 'סמ״ק (מ״ל)', 1),
    modern('volume', 'liter', 'ליטר', 1000),
    modern('volume', 'cubicMeter', 'מ״ק', 1_000_000),
];

export function unitsOf(category: UnitsCategory): readonly Unit[] {
    return UNITS.filter((unit) => unit.category === category);
}

export function findUnit(key: string): Unit | undefined {
    return UNITS.find((unit) => unit.key === key);
}

/** A unit's size in today's base units (cm, cc) by `opinion`. */
function toBase(unit: Unit, opinion: UnitsOpinion): number {
    return unit.isTraditional ? unit.size * BASE[opinion][unit.category] : unit.size;
}

/** `value` of `from` in `to`, of the same category. */
export function convert(value: number, from: Unit, to: Unit, opinion: UnitsOpinion): number {
    if (from.category !== to.category) {
        throw new Error(`Can't convert ${from.key} to ${to.key}.`);
    }
    return (value * toBase(from, opinion)) / toBase(to, opinion);
}

const WHOLE = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 });
const SIGNIFICANT = new Intl.NumberFormat('he-IL', { maximumSignificantDigits: 4 });

/** A converted value for show: whole from a thousand up, else four significant digits. */
export function formatAmount(value: number): string {
    return Math.abs(value) >= 1000 ? WHOLE.format(value) : SIGNIFICANT.format(value);
}

/** A typed amount, or undefined when it isn't one ("1.5", "1,5" and "" are; "abc" isn't). */
export function parseAmount(text: string): number | undefined {
    const normalized = text.trim().replace(',', '.');
    if (!normalized || !/^\d*\.?\d*$/.test(normalized) || normalized === '.') {
        return undefined;
    }
    return Number(normalized);
}
