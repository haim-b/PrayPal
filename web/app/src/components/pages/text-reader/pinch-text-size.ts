/** Changes the text's size by pinching it, keeping the line between the fingers in its place (issue #66). */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import type { Virtualizer } from '@tanstack/react-virtual';
import { clampTextSize } from '../../../managers/settings/text-size';

interface Point {
    readonly clientX: number;
    readonly clientY: number;
}

const distanceOf = (a: Point, b: Point) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/** A pinch, from when the second finger comes down. */
export class Pinch {
    private readonly startDistance: number;

    constructor(
        a: Point,
        b: Point,
        private readonly startSize: number,
    ) {
        this.startDistance = Math.max(distanceOf(a, b), 1);
    }

    /** The text's size with the fingers here: it grows as the distance between them does. */
    sizeAt(a: Point, b: Point): number {
        return clampTextSize((this.startSize * distanceOf(a, b)) / this.startDistance);
    }
}

/** The place in the text that stays between the fingers: this far (0 to 1) down this row, at this height on the screen. */
interface Anchor {
    readonly rowIndex: number;
    readonly fraction: number;
    y: number;
}

/** The paragraph's row at `y`, or the nearest one. (A heading's row can stick over the paragraphs.) */
function findAnchor(rows: readonly HTMLElement[], isHeading: (index: number) => boolean, y: number): Anchor | undefined {
    let best: { row: HTMLElement; rect: DOMRect; distance: number } | undefined;
    for (const row of rows) {
        if (isHeading(Number(row.dataset.index))) {
            continue;
        }
        const rect = row.getBoundingClientRect();
        const distance = Math.max(rect.top - y, y - rect.bottom, 0);
        if (!best || distance < best.distance) {
            best = { row, rect, distance };
        }
    }
    return best && { rowIndex: Number(best.row.dataset.index), fraction: (y - best.rect.top) / Math.max(best.rect.height, 1), y };
}

/**
 * Lets a two-finger pinch on `scrollElement` change `textSize`, while `isEnabled`. The browser's own zoom is off
 * meanwhile. `onEnd` comes when the fingers are lifted.
 */
export function usePinchTextSize(options: {
    readonly scrollElement: HTMLElement | null;
    readonly virtualizer: Virtualizer<HTMLDivElement, Element>;
    readonly isHeading: (rowIndex: number) => boolean;
    readonly isEnabled: boolean;
    readonly textSize: number;
    readonly onChange: (size: number) => void;
    readonly onEnd: () => void;
}): void {
    const { scrollElement, virtualizer, isEnabled, textSize } = options;
    const latest = useRef(options);
    const anchor = useRef<Anchor | undefined>(undefined);
    useLayoutEffect(() => {
        latest.current = options;
    });

    useEffect(() => {
        if (!isEnabled || !scrollElement) {
            return;
        }

        let pinch: Pinch | undefined;
        const end = () => {
            if (pinch) {
                pinch = undefined;
                anchor.current = undefined;
                virtualizer.shouldAdjustScrollPositionOnItemSizeChange = undefined;
                latest.current.onEnd();
            }
        };

        const onStart = (event: TouchEvent) => {
            if (event.touches.length !== 2) {
                end();
                return;
            }
            event.preventDefault();
            const [a, b] = event.touches;
            pinch = new Pinch(a, b, latest.current.textSize);
            anchor.current = findAnchor(rowsOf(scrollElement), latest.current.isHeading, (a.clientY + b.clientY) / 2);
            // The anchor alone decides the position meanwhile, not the list's own corrections.
            virtualizer.shouldAdjustScrollPositionOnItemSizeChange = () => false;
        };
        const onMove = (event: TouchEvent) => {
            if (!pinch || event.touches.length !== 2) {
                return;
            }
            // (It can't be canceled if the text was already scrolling when the second finger came down.)
            if (event.cancelable) {
                event.preventDefault();
            }
            const [a, b] = event.touches;
            if (anchor.current) {
                anchor.current.y = (a.clientY + b.clientY) / 2;
                holdAnchor(scrollElement, virtualizer, anchor.current);
            }
            const size = pinch.sizeAt(a, b);
            // At once, so the rows are measured in the last size even if the fingers are lifted right after it.
            flushSync(() => latest.current.onChange(size));
        };
        const onLift = (event: TouchEvent) => {
            if (event.touches.length < 2) {
                end();
            }
        };

        const listeners = new AbortController();
        const { signal } = listeners;
        scrollElement.addEventListener('touchstart', onStart, { passive: false, signal });
        scrollElement.addEventListener('touchmove', onMove, { passive: false, signal });
        scrollElement.addEventListener('touchend', onLift, { signal });
        scrollElement.addEventListener('touchcancel', onLift, { signal });
        const { touchAction } = scrollElement.style;
        scrollElement.style.touchAction = 'pan-y';

        return () => {
            end();
            listeners.abort();
            scrollElement.style.touchAction = touchAction;
        };
    }, [isEnabled, scrollElement, virtualizer]);

    // Measure the rows in the new size at once, not after the browser reports it, so no frame shows them overlapping.
    useLayoutEffect(() => {
        if (anchor.current && scrollElement) {
            const heights = rowsOf(scrollElement).map((row) => [Number(row.dataset.index), row.offsetHeight] as const);
            // The rows out of sight were measured in the old size, which would make the text jump on reaching them.
            virtualizer.measure();
            for (const [index, height] of heights) {
                virtualizer.resizeItem(index, height);
            }
            // Brings the list's own heights up to date.
            virtualizer.getTotalSize();
            holdAnchor(scrollElement, virtualizer, anchor.current);
        }
    }, [textSize, scrollElement, virtualizer]);

    // After every render, since each measurement moves the rows.
    useLayoutEffect(() => {
        if (anchor.current && scrollElement) {
            holdAnchor(scrollElement, virtualizer, anchor.current);
        }
    });
}

const rowsOf = (scrollElement: HTMLElement): HTMLElement[] => [...scrollElement.querySelectorAll<HTMLElement>('[data-index]')];

/** Goes by the list's measurements and not by the row's element, which may not be placed yet. */
function holdAnchor(scrollElement: HTMLElement, virtualizer: Virtualizer<HTMLDivElement, Element>, anchor: Anchor): void {
    const row = virtualizer.measurementsCache[anchor.rowIndex];
    if (row) {
        const offset = Math.max(row.start + anchor.fraction * row.size - (anchor.y - scrollElement.getBoundingClientRect().top), 0);
        // The list hears of a scroll only in the next frame, and would render the rows of the old place until then.
        virtualizer.scrollOffset = offset;
        scrollElement.scrollTop = offset;
    }
}
