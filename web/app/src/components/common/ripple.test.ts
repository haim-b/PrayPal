import { describe, expect, it } from 'vitest';
import { rippleGeometry } from './ripple';

describe('ripple geometry', () => {
    const row = { width: 400, height: 60 };

    it('is centred on the press', () => {
        const { left, top, size } = rippleGeometry(row, 100, 20);
        expect(left + size / 2).toBeCloseTo(100);
        expect(top + size / 2).toBeCloseTo(20);
    });

    it('reaches the farthest corner, wherever the press is', () => {
        for (const [x, y] of [
            [0, 0],
            [100, 20],
            [400, 60],
            [200, 30],
        ]) {
            const { size } = rippleGeometry(row, x, y);
            const corners = [
                [0, 0],
                [row.width, 0],
                [0, row.height],
                [row.width, row.height],
            ].map(([cx, cy]) => Math.hypot(cx - x, cy - y));
            expect(size / 2).toBeCloseTo(Math.max(...corners));
        }
    });
});
