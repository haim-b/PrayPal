import { useRef, type TouchEvent } from 'react';

/** Where a swipe takes you: to the next item in reading order, or back to the previous one. */
export type SwipeDirection = 'next' | 'previous';

/** How far the finger must travel sideways, in pixels. */
const MIN_DISTANCE = 60;
/** How much more sideways than up or down the swipe must be, so scrolling a page doesn't count. */
const MIN_HORIZONTAL_RATIO = 1.5;
/** A slower drag is not a swipe. */
const MAX_DURATION_MS = 600;

interface TouchStart {
    readonly x: number;
    readonly y: number;
    readonly time: number;
}

/**
 * Touch handlers that report a horizontal swipe. In a right-to-left layout the next item is on the left, so
 * swiping the finger rightwards brings it in. Swipes that start on a text field or in something that scrolls
 * sideways belong to it and are ignored.
 */
export function useSwipe(onSwipe: (direction: SwipeDirection) => void, dir: 'ltr' | 'rtl') {
    const start = useRef<TouchStart | undefined>(undefined);

    return {
        onTouchStart: (event: TouchEvent) => {
            const touch = event.touches[0];
            start.current =
                event.touches.length === 1 && !ownsSwipe(event.target) ? { x: touch.clientX, y: touch.clientY, time: event.timeStamp } : undefined;
        },
        onTouchMove: (event: TouchEvent) => {
            // A second finger (pinch zoom) is not a swipe.
            if (event.touches.length > 1) {
                start.current = undefined;
            }
        },
        onTouchEnd: (event: TouchEvent) => {
            const from = start.current;
            start.current = undefined;
            const touch = event.changedTouches[0];
            if (!from || !touch) {
                return;
            }

            const dx = touch.clientX - from.x;
            const dy = touch.clientY - from.y;
            const isSwipe =
                Math.abs(dx) >= MIN_DISTANCE &&
                Math.abs(dx) >= MIN_HORIZONTAL_RATIO * Math.abs(dy) &&
                event.timeStamp - from.time <= MAX_DURATION_MS;

            if (isSwipe) {
                const towardsEnd = dir === 'rtl' ? dx > 0 : dx < 0;
                onSwipe(towardsEnd ? 'next' : 'previous');
            }
        },
        onTouchCancel: () => {
            start.current = undefined;
        },
    };
}

/** Whether the touch started on something that uses sideways drags itself. */
function ownsSwipe(target: EventTarget | null): boolean {
    for (let element = target instanceof Element ? target : null; element; element = element.parentElement) {
        if (element.matches('input, textarea, select, [contenteditable="true"], [data-no-swipe]')) {
            return true;
        }

        const { overflowX } = getComputedStyle(element);
        if ((overflowX === 'auto' || overflowX === 'scroll') && element.scrollWidth > element.clientWidth) {
            return true;
        }
    }
    return false;
}
