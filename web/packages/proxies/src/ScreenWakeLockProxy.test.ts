import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScreenWakeLockProxy } from './ScreenWakeLockProxy';

class FakeSentinel {
    released = false;
    readonly release = vi.fn(async () => {
        this.released = true;
    });
}

/** A browser with the Wake Lock API: `navigator.wakeLock` and a `document` whose visibility can change. */
function fakeBrowser() {
    const sentinels: FakeSentinel[] = [];
    let resolveNext: (() => void) | undefined;
    const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
    const request = vi.fn(
        () =>
            new Promise<FakeSentinel>((resolve) => {
                const sentinel = new FakeSentinel();
                sentinels.push(sentinel);
                resolveNext = () => resolve(sentinel);
            }),
    );
    vi.stubGlobal('navigator', { wakeLock: { request } });
    vi.stubGlobal('document', doc);

    return {
        request,
        sentinels,
        grant: () => resolveNext?.(),
        setVisible: (visible: boolean) => {
            doc.visibilityState = visible ? 'visible' : 'hidden';
            doc.dispatchEvent(new Event('visibilitychange'));
        },
    };
}

/** Lets pending promise callbacks run. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('ScreenWakeLockProxy', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('holds the lock until sleep is allowed', async () => {
        const browser = fakeBrowser();
        const proxy = new ScreenWakeLockProxy();
        expect(proxy.isSupported).toBe(true);

        const keeping = proxy.keepOn();
        browser.grant();
        await keeping;
        await proxy.keepOn(); // Already held: no second request.
        expect(browser.request).toHaveBeenCalledTimes(1);

        await proxy.allowSleep();
        expect(browser.sentinels[0].release).toHaveBeenCalled();
    });

    it('takes the lock again when the app comes back, only while wanted', async () => {
        const browser = fakeBrowser();
        const proxy = new ScreenWakeLockProxy();

        const keeping = proxy.keepOn();
        browser.grant();
        await keeping;

        // The browser drops the lock in the background.
        browser.sentinels[0].released = true;
        browser.setVisible(false);
        browser.setVisible(true);
        expect(browser.request).toHaveBeenCalledTimes(2);
        browser.grant();
        await flush();

        await proxy.allowSleep();
        expect(browser.sentinels[1].release).toHaveBeenCalled();

        browser.setVisible(false);
        browser.setVisible(true);
        expect(browser.request).toHaveBeenCalledTimes(2);
    });

    it('releases a lock granted after sleep was allowed', async () => {
        const browser = fakeBrowser();
        const proxy = new ScreenWakeLockProxy();

        const keeping = proxy.keepOn();
        await proxy.allowSleep();
        browser.grant();
        await keeping;

        expect(browser.sentinels[0].release).toHaveBeenCalled();
    });

    it('does nothing without the API', async () => {
        vi.stubGlobal('navigator', {});
        const proxy = new ScreenWakeLockProxy();
        expect(proxy.isSupported).toBe(false);
        await proxy.keepOn();
        await proxy.allowSleep();
    });
});
