import { describe, expect, it } from 'vitest';
import { autoScrollPixelsPerSecond, AutoScroller, clampAutoScrollSpeed, MAX_AUTO_SCROLL_SPEED } from './auto-scroll';

/** An element that rounds its position to whole pixels, as a browser may. */
function createTarget(scrollTop = 0) {
    let top = scrollTop;
    return {
        scrollHeight: 1000,
        clientHeight: 400,
        get scrollTop() {
            return top;
        },
        set scrollTop(value: number) {
            top = Math.round(value);
        },
    };
}

/** Runs frames, 16 ms apart, from `from` to `to`. Returns whether the last one was before the end of the text. */
function run(scroller: AutoScroller, from: number, to: number): boolean {
    let goesOn = true;
    for (let now = from; now <= to && goesOn; now += 16) {
        goesOn = scroller.frame(now);
    }
    return goesOn;
}

describe('the speed of auto scrolling (issue #62)', () => {
    it('grows with every step, and with the font', () => {
        const speeds = Array.from({ length: MAX_AUTO_SCROLL_SPEED }, (_, i) => autoScrollPixelsPerSecond(i + 1, 18));
        expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
        expect(new Set(speeds).size).toBe(MAX_AUTO_SCROLL_SPEED);
        expect(autoScrollPixelsPerSecond(5, 36)).toBeCloseTo(2 * autoScrollPixelsPerSecond(5, 18));
    });

    it('stays in its range', () => {
        expect([-3, 0, 4.4, 99].map(clampAutoScrollSpeed)).toEqual([1, 1, 4, MAX_AUTO_SCROLL_SPEED]);
    });
});

describe('AutoScroller', () => {
    it('keeps the pace even when each frame is less than a pixel', () => {
        const target = createTarget();
        run(new AutoScroller(target, () => 5), 0, 10_000);
        expect(target.scrollTop).toBeGreaterThanOrEqual(49);
        expect(target.scrollTop).toBeLessThanOrEqual(50);
    });

    it('waits while a finger is on the text and until its fling ends, then goes on from there', () => {
        const target = createTarget();
        const scroller = new AutoScroller(target, () => 50);
        scroller.hold();
        run(scroller, 0, 2000);
        expect(target.scrollTop).toBe(0);

        scroller.release(2000);
        for (let now = 2016; now < 3000; now += 16) {
            // The fling.
            target.scrollTop += 2;
            scroller.onScroll(now);
            scroller.frame(now);
        }
        const afterFling = target.scrollTop;
        expect(afterFling).toBe(124);

        run(scroller, 3000, 3300);
        expect(target.scrollTop).toBe(afterFling);
        run(scroller, 3300, 5400);
        expect(target.scrollTop).toBeGreaterThan(afterFling + 90);
    });

    it('goes on from where a jump led', () => {
        const target = createTarget();
        const scroller = new AutoScroller(target, () => 50);
        run(scroller, 0, 1000);
        target.scrollTop = 300;
        run(scroller, 1016, 2016);
        expect(target.scrollTop).toBeGreaterThan(340);
        expect(target.scrollTop).toBeLessThan(360);
    });

    it("doesn't leap after the app was in the background", () => {
        const target = createTarget();
        const scroller = new AutoScroller(target, () => 50);
        scroller.frame(0);
        scroller.frame(60_000);
        expect(target.scrollTop).toBeLessThanOrEqual(5);
    });

    it('stops at the end of the text', () => {
        const target = createTarget(580);
        expect(run(new AutoScroller(target, () => 50), 0, 5000)).toBe(false);
        expect(target.scrollTop).toBeGreaterThanOrEqual(599);
    });
});
