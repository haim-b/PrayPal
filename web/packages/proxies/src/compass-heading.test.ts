import { describe, expect, it } from 'vitest';
import { headingFromRotation, rotationFromEuler } from './compass-heading';

const heading = (alpha: number, beta: number, gamma: number) =>
    headingFromRotation(rotationFromEuler(alpha, beta, gamma));

/** Close on the circle (359.9 is close to 0). */
const expectHeading = (actual: number, expected: number) =>
    expect(Math.abs(((actual - expected + 540) % 360) - 180)).toBeLessThan(1e-6);

describe('compass heading (issue #60)', () => {
    it('is where the top of a flat device points', () => {
        expectHeading(heading(0, 0, 0), 0);
        // Alpha turns counter-clockwise: the top points west.
        expectHeading(heading(90, 0, 0), 270);
        expectHeading(heading(300, 0, 0), 60);
    });

    it("doesn't change as the device tilts", () => {
        for (const [beta, gamma] of [
            [30, 0],
            [60, 0],
            [0, 40],
            [-30, 20],
            [50, -60],
        ]) {
            expectHeading(heading(30, beta, gamma), 330);
        }
    });

    it('is where the back points when the device is upright', () => {
        expectHeading(heading(0, 90, 0), 0);
        expectHeading(heading(90, 90, 0), 270);
        // Tilted past upright, toward the user: the back still points the same way.
        expectHeading(heading(90, 100, 0), 270);
    });
});
