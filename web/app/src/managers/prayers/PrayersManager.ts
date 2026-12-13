import type { TextDocument } from '@praypal/contracts';
import type { ContentContext, DayJewishInfo } from '@praypal/content';

/**
 * Two Hebrew days a text may be for, whose texts differ, so the user chooses:
 * - `mealStart`: a blessing after food, between sunset and dawn: did the meal start before sunset (`days[0]`) or after
 *   it (`days[1]`)?
 * - `chanukahNight`: Chanukah candles in the morning: last night's (`days[0]`) or tonight's (`days[1]`)?
 */
export interface DayQuestion {
    readonly kind: 'mealStart' | 'chanukahNight';
    readonly days: readonly [DayJewishInfo, DayJewishInfo];
}

/** A generated text. Like the Xamarin app, a text that failed part way is still shown, with a message. */
export interface GeneratedText {
    readonly document: TextDocument;
    /** A notice for the user from the text itself (`NotificationException`), such as a missing count. */
    readonly warning?: string;
    /** Generation failed; `document` holds what was generated before the failure. */
    readonly failed: boolean;
    /** The Hebrew day the text was built for. */
    readonly day: DayJewishInfo;
    /**
     * Set when the text could be for either of two days and their texts differ. The text is built for the later day;
     * to build it for the other, pass that day to `generate`.
     */
    readonly dayQuestion?: DayQuestion;
}

/**
 * The prayer and book texts, built for the user's nusach, place and day (`TextPresenterViewModel.GenerateContentAsync`
 * and the static text providers in C#).
 */
export interface PrayersManager {
    /** Whether the text exists in the user's nusach (Arvit, for example, has no Baladi version). */
    hasText(textName: string): boolean;
    /**
     * Builds a text. `parameter` selects the part of a book, such as which Psalms. `day` builds it for that Hebrew day
     * instead of the one the time gives (the user's answer to a `dayQuestion`). Throws when the text doesn't exist.
     */
    generate(textName: string, parameter?: string, day?: DayJewishInfo): Promise<GeneratedText>;
    /** The texts and settings, for screens that compose their own text (Me'ein Shalosh, Psalms). */
    getContentContext(): Promise<ContentContext>;
}
export const PrayersManager = Symbol.for('PrayersManager');
