/**
 * The Android (Material) touch ripple (issue #42): a circle that widens from where the row was pressed until it covers
 * the row, then fades when the finger lifts. Any element with a `data-ripple` attribute gets it; one listener on the
 * document handles them all, so components only add the attribute.
 */

/** How long the circle takes to cover the element. */
const EXPAND_MS = 450;
/** How long it takes to fade after release, once it has finished widening. */
const FADE_MS = 300;
/** Below this many pixels of movement a press still counts as a tap; more is a scroll, which cancels the ripple. */
const MOVE_SLOP = 10;

/** Where the circle goes: centred on the press, with a radius that reaches the element's farthest corner. */
export function rippleGeometry(
    rect: { readonly width: number; readonly height: number },
    x: number,
    y: number,
): { left: number; top: number; size: number } {
    const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
    return { left: x - radius, top: y - radius, size: radius * 2 };
}

function prefersReducedMotion(): boolean {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function startRipple(host: HTMLElement, event: PointerEvent): void {
    const rect = host.getBoundingClientRect();
    const reduced = prefersReducedMotion();
    // With reduced motion the circle doesn't widen: it starts covering the element and only fades in and out.
    const { left, top, size } = reduced
        ? rippleGeometry(rect, rect.width / 2, rect.height / 2)
        : rippleGeometry(rect, event.clientX - rect.left, event.clientY - rect.top);

    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.setAttribute('aria-hidden', 'true');
    Object.assign(ripple.style, { left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px` });
    host.appendChild(ripple);

    const started = performance.now();
    const grow = ripple.animate(
        reduced
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [
                  { transform: 'scale(0)', opacity: 1 },
                  { transform: 'scale(1)', opacity: 1 },
              ],
        { duration: reduced ? FADE_MS : EXPAND_MS, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' },
    );

    let released = false;
    const release = (cancelled: boolean) => {
        if (released) {
            return;
        }
        released = true;
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onCancel, true);
        window.removeEventListener('pointermove', onMove, true);

        // A tap lets the circle finish widening before it fades, as on Android; a scroll fades it at once.
        const wait = cancelled ? 0 : Math.max(0, EXPAND_MS - (performance.now() - started));
        window.setTimeout(() => {
            grow.commitStyles();
            const fade = ripple.animate([{ opacity: getComputedStyle(ripple).opacity }, { opacity: 0 }], {
                duration: FADE_MS,
                easing: 'linear',
                fill: 'forwards',
            });
            fade.onfinish = () => ripple.remove();
        }, reduced ? 0 : wait);
    };

    const onUp = (e: PointerEvent) => {
        if (e.pointerId === event.pointerId) {
            release(false);
        }
    };
    const onCancel = (e: PointerEvent) => {
        if (e.pointerId === event.pointerId) {
            release(true);
        }
    };
    const onMove = (e: PointerEvent) => {
        if (e.pointerId === event.pointerId && Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) > MOVE_SLOP) {
            release(true);
        }
    };

    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('pointermove', onMove, true);
}

function onPointerDown(event: PointerEvent): void {
    // The main button, or any touch or pen.
    if (event.button !== 0 || !(event.target instanceof Element)) {
        return;
    }

    const host = event.target.closest<HTMLElement>('[data-ripple]');
    if (host && !host.matches(':disabled, [aria-disabled="true"]')) {
        startRipple(host, event);
    }
}

let installed = false;

/** Turns on the ripple for every `data-ripple` element. Call once at startup. */
export function installRipple(): void {
    if (installed || typeof document === 'undefined') {
        return;
    }
    installed = true;
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
}
