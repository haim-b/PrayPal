import { describe, expect, it } from 'vitest';
import { convert, findUnit, formatAmount, parseAmount, unitsOf } from './units';

const unit = (key: string) => {
    const found = findUnit(key);
    if (!found) {
        throw new Error(key);
    }
    return found;
};

describe('unit conversion', () => {
    it("gives an amah of 48 cm by Rav Chaim Na'eh and 57.6 cm by the Chazon Ish", () => {
        expect(convert(1, unit('amah'), unit('cm'), 'naeh')).toBeCloseTo(48);
        expect(convert(1, unit('amah'), unit('cm'), 'chazonIsh')).toBeCloseTo(57.6);
    });

    it("gives a revi'it of 86.4 cc and 150 cc", () => {
        expect(convert(1, unit('reviit'), unit('cc'), 'naeh')).toBeCloseTo(86.4);
        expect(convert(1, unit('reviit'), unit('cc'), 'chazonIsh')).toBeCloseTo(150);
    });

    it('keeps the measures of Chazal in their ratios whatever the opinion', () => {
        for (const opinion of ['naeh', 'chazonIsh'] as const) {
            expect(convert(1, unit('amah'), unit('tefach'), opinion)).toBeCloseTo(6);
            expect(convert(1, unit('mil'), unit('amah'), opinion)).toBeCloseTo(2000);
            expect(convert(7.5, unit('ris'), unit('mil'), opinion)).toBeCloseTo(1);
            expect(convert(1, unit('seah'), unit('beitzah'), opinion)).toBeCloseTo(144);
            expect(convert(1, unit('mikveh'), unit('seah'), opinion)).toBeCloseTo(40);
        }
    });

    it("gives a mil of 960 m by Rav Chaim Na'eh", () => {
        expect(convert(1, unit('mil'), unit('m'), 'naeh')).toBeCloseTo(960);
    });

    it("converts between today's units without an opinion mattering", () => {
        expect(convert(2.5, unit('km'), unit('m'), 'naeh')).toBe(2500);
        expect(convert(1, unit('liter'), unit('cc'), 'chazonIsh')).toBe(1000);
    });

    it("doesn't convert a length to a volume", () => {
        expect(() => convert(1, unit('amah'), unit('liter'), 'naeh')).toThrow();
    });

    it("lists each category with Chazal's measures first", () => {
        const length = unitsOf('length');
        expect(length.every((u) => u.category === 'length')).toBe(true);
        expect(length.findIndex((u) => !u.isTraditional)).toBe(length.filter((u) => u.isTraditional).length);
    });

    it('formats amounts readably', () => {
        expect(formatAmount(48)).toBe('48');
        expect(formatAmount(86.4)).toBe('86.4');
        expect(formatAmount(0.020833333)).toBe('0.02083');
        expect(formatAmount(248832)).toBe('248,832');
    });

    it('parses typed amounts', () => {
        expect(parseAmount('1.5')).toBe(1.5);
        expect(parseAmount('1,5')).toBe(1.5);
        expect(parseAmount(' 3 ')).toBe(3);
        expect(parseAmount('')).toBeUndefined();
        expect(parseAmount('.')).toBeUndefined();
        expect(parseAmount('abc')).toBeUndefined();
        expect(parseAmount('-1')).toBeUndefined();
    });
});
