import { action, makeObservable, observable } from 'mobx';
import { tf } from '../../i18n';
import { formatTime } from './format';

/** How long before the end of Shma's time the app warns about it. */
export const SHMA_WARNING_MS = 15 * 60 * 1000;

/** How often a screen showing the reminder checks the time again. */
export const SHMA_REMINDER_REFRESH_MS = 60 * 1000;

/** Whole minutes left until `endOfShma` when it is within the warning window, otherwise undefined. */
export function getShmaMinutesLeft(endOfShma: Date | undefined, now: Date): number | undefined {
    if (!endOfShma) {
        return undefined;
    }

    const left = endOfShma.getTime() - now.getTime();
    return left > 0 && left <= SHMA_WARNING_MS ? Math.ceil(left / 60000) : undefined;
}

/**
 * The warning that the time for Shma is about to end, shown on the summary and in Shacharit (issue #63). Once
 * dismissed, it stays hidden until the next day's end of Shma.
 */
export class ShmaReminder {
    /** The warning to show, or undefined. */
    @observable notice: string | undefined = undefined;

    private currentEndOfShma: number | undefined;
    private dismissedEndOfShma: number | undefined;

    constructor() {
        makeObservable(this);
    }

    @action update(endOfShma: Date | undefined, now: Date): void {
        this.currentEndOfShma = endOfShma?.getTime();
        const minutesLeft = getShmaMinutesLeft(endOfShma, now);
        this.notice =
            endOfShma && minutesLeft !== undefined && this.dismissedEndOfShma !== this.currentEndOfShma
                ? tf('EndOfShmaSoonNotice', minutesLeft, formatTime(endOfShma))
                : undefined;
    }

    @action dismiss(): void {
        this.dismissedEndOfShma = this.currentEndOfShma;
        this.notice = undefined;
    }
}
