/** Scrolls a text by itself, at a steady pace (issue #62). */
import { useEffect, useRef } from 'react';

export const MAX_AUTO_SCROLL_SPEED = 10;

/** The slowest speed, in heights of the text's font a second: a line every ten seconds. */
const SLOWEST_EMS_PER_SECOND = 0.15;
/** Each speed is faster than the one before it by this much, so every step feels the same. */
const SPEED_STEP = 1.5;
/** A frame longer than this (the app was in the background) scrolls only this much. */
const MAX_FRAME_MS = 100;
/** How long the text rests after the reader's own scroll, a fling included, before it goes on. */
const REST_AFTER_SCROLL_MS = 400;
/** The position differs from ours by more than rounding: something else scrolled. */
const FOREIGN_SCROLL_PX = 2;

export function clampAutoScrollSpeed(speed: number): number {
    return Math.min(MAX_AUTO_SCROLL_SPEED, Math.max(1, Math.round(speed)));
}

/** By the font's size, so the same speed passes the same text in a small font and in a large one. */
export function autoScrollPixelsPerSecond(speed: number, fontSize: number): number {
    return SLOWEST_EMS_PER_SECOND * SPEED_STEP ** (clampAutoScrollSpeed(speed) - 1) * fontSize;
}

export type ScrollTarget = Pick<HTMLElement, 'scrollTop' | 'scrollHeight' | 'clientHeight'>;

/** Moves the target a little on every frame, and gives way while the reader touches or scrolls the text. */
export class AutoScroller {
    /** The exact position: a slow speed moves less than a pixel a frame, which `scrollTop` may round away. */
    private position: number;
    private lastFrame: number | undefined;
    private isHeld = false;
    private restUntil = -Infinity;

    constructor(
        private readonly target: ScrollTarget,
        private readonly getPixelsPerSecond: () => number,
    ) {
        this.position = target.scrollTop;
    }

    /** A finger is on the text. */
    hold(): void {
        this.isHeld = true;
    }

    release(now: number): void {
        this.isHeld = false;
        this.rest(now);
    }

    /** The reader scrolled with the wheel or the keyboard. */
    rest(now: number): void {
        this.restUntil = now + REST_AFTER_SCROLL_MS;
    }

    /** Scroll events while resting are the reader's fling, which writing `scrollTop` would stop. */
    onScroll(now: number): void {
        if (now < this.restUntil) {
            this.rest(now);
        }
    }

    /** Scrolls for the time since the last frame. Returns false at the end of the text. */
    frame(now: number): boolean {
        const elapsed = Math.min(now - (this.lastFrame ?? now), MAX_FRAME_MS);
        this.lastFrame = now;

        const { target } = this;
        if (this.isHeld || now < this.restUntil) {
            this.position = target.scrollTop;
            return true;
        }

        // A jump, or the list correcting its place as rows are measured.
        if (Math.abs(target.scrollTop - this.position) > FOREIGN_SCROLL_PX) {
            this.position = target.scrollTop;
        }

        const end = target.scrollHeight - target.clientHeight;
        if (target.scrollTop >= end - 1) {
            return false;
        }

        this.position = Math.min(end, this.position + (this.getPixelsPerSecond() * Math.max(elapsed, 0)) / 1000);
        target.scrollTop = this.position;
        return true;
    }
}

const SCROLL_KEYS: ReadonlySet<string> = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/**
 * Scrolls `scrollElement` while `isRunning`, and calls `onEnd` at the end of the text. `textElement` is in the text's
 * font size.
 */
export function useAutoScroll(options: {
    readonly scrollElement: HTMLElement | null;
    readonly textElement: { readonly current: HTMLElement | null };
    readonly isRunning: boolean;
    readonly speed: number;
    readonly onEnd: () => void;
}): void {
    const { scrollElement, textElement, isRunning } = options;
    const latest = useRef(options);
    useEffect(() => {
        latest.current = options;
    });

    useEffect(() => {
        if (!isRunning || !scrollElement) {
            return;
        }

        // Read as it goes: pinching can change the font's size.
        const scroller = new AutoScroller(scrollElement, () => {
            const fontSize = parseFloat(getComputedStyle(textElement.current ?? scrollElement).fontSize);
            return autoScrollPixelsPerSecond(latest.current.speed, fontSize);
        });

        const listeners = new AbortController();
        const listen = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) =>
            scrollElement.addEventListener(type, listener, { passive: true, signal: listeners.signal });
        const release = (event: TouchEvent) => event.touches.length === 0 && scroller.release(performance.now());
        listen('touchstart', () => scroller.hold());
        listen('touchend', release);
        listen('touchcancel', release);
        listen('wheel', () => scroller.rest(performance.now()));
        listen('keydown', (event) => SCROLL_KEYS.has(event.key) && scroller.rest(performance.now()));
        listen('scroll', () => scroller.onScroll(performance.now()));

        let request = requestAnimationFrame(function step(now) {
            if (scroller.frame(now)) {
                request = requestAnimationFrame(step);
            } else {
                latest.current.onEnd();
            }
        });

        return () => {
            cancelAnimationFrame(request);
            listeners.abort();
        };
    }, [isRunning, scrollElement, textElement]);
}
