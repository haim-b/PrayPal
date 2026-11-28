import type { ScreenWakeService } from '@praypal/contracts';

/**
 * The Screen Wake Lock API (the Android WebView has it since Chromium 84). The browser drops the lock when the app
 * goes to the background, so it is taken again when the app is visible and still wants it.
 */
export class ScreenWakeLockProxy implements ScreenWakeService {
    readonly isSupported: boolean = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

    private wanted = false;
    private sentinel: WakeLockSentinel | undefined;

    constructor() {
        if (this.isSupported && typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (this.wanted && document.visibilityState === 'visible') {
                    void this.acquire();
                }
            });
        }
    }

    async keepOn(): Promise<void> {
        this.wanted = true;
        await this.acquire();
    }

    async allowSleep(): Promise<void> {
        this.wanted = false;
        const sentinel = this.sentinel;
        this.sentinel = undefined;
        await sentinel?.release();
    }

    private async acquire(): Promise<void> {
        if (!this.isSupported || (this.sentinel && !this.sentinel.released)) {
            return;
        }

        try {
            const sentinel = await navigator.wakeLock.request('screen');
            if (this.wanted) {
                this.sentinel = sentinel;
            } else {
                // Released while the request was pending.
                await sentinel.release();
            }
        } catch {
            // Refused, e.g. while the page is hidden or by battery saver. The screen just times out as usual.
        }
    }
}
