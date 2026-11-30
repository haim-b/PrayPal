import { describe, expect, it } from 'vitest';
import { ACCENT_NAMES, accentContrast, accentShades, DEFAULT_ACCENT, isAccentName } from './accent-palettes';

describe('accent palettes (issue #10)', () => {
    it('gives every accent the eleven shades of the theme', () => {
        for (const name of ACCENT_NAMES) {
            expect(Object.keys(accentShades(name))).toEqual([
                '50',
                '100',
                '200',
                '300',
                '400',
                '500',
                '600',
                '700',
                '800',
                '900',
                '950',
            ]);
            expect(Object.values(accentShades(name)).every((color) => /^#[0-9A-F]{6}$/.test(color))).toBe(true);
        }
    });

    it("keeps the app's blue as it was", () => {
        expect(DEFAULT_ACCENT).toBe('blue');
        expect(accentShades('blue')).toMatchObject({ 500: '#2196F3', 950: '#082C66' });
    });

    it('darkens the 900 for a 950', () => {
        expect(accentShades('green')[950]).toBe('#113B14');
    });

    it('puts dark text on the light accents', () => {
        expect(accentContrast('orange')).not.toBe('white');
        expect(accentContrast('blue')).toBe('white');
    });

    it('knows its names', () => {
        expect(isAccentName('teal')).toBe(true);
        expect(isAccentName('yellow')).toBe(false);
    });
});
