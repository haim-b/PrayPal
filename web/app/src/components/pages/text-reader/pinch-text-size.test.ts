import { describe, expect, it } from 'vitest';
import { MAX_TEXT_SIZE, MIN_TEXT_SIZE } from '../../../managers/settings/text-size';
import { Pinch } from './pinch-text-size';

const at = (clientX: number, clientY: number) => ({ clientX, clientY });

describe('Pinch (issue #66)', () => {
    it('scales the size by the distance between the fingers, in any direction', () => {
        const pinch = new Pinch(at(100, 100), at(200, 100), 20);
        expect(pinch.sizeAt(at(100, 100), at(200, 100))).toBe(20);
        expect(pinch.sizeAt(at(75, 100), at(225, 100))).toBe(30);
        expect(pinch.sizeAt(at(150, 50), at(150, 130))).toBe(16);
    });

    it("doesn't change the size when both fingers move together", () => {
        expect(new Pinch(at(100, 100), at(200, 100), 20).sizeAt(at(100, 400), at(200, 400))).toBe(20);
    });

    it('stays in the range, and comes back from its end with the fingers', () => {
        const pinch = new Pinch(at(100, 100), at(200, 100), 20);
        expect(pinch.sizeAt(at(0, 100), at(900, 100))).toBe(MAX_TEXT_SIZE);
        expect(pinch.sizeAt(at(100, 100), at(110, 100))).toBe(MIN_TEXT_SIZE);
        expect(pinch.sizeAt(at(100, 100), at(200, 100))).toBe(20);
    });

    it('starts from fingers at the same point', () => {
        expect(new Pinch(at(5, 5), at(5, 5), 20).sizeAt(at(5, 5), at(5, 5))).toBe(MIN_TEXT_SIZE);
    });
});
