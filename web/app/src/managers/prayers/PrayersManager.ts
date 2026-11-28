import type { TextDocument } from '@praypal/contracts';
import type { ContentContext } from '@praypal/content';

/** A generated text. Like the Xamarin app, a text that failed part way is still shown, with a message. */
export interface GeneratedText {
    readonly document: TextDocument;
    /** A notice for the user from the text itself (`NotificationException`), such as a missing count. */
    readonly warning?: string;
    /** Generation failed; `document` holds what was generated before the failure. */
    readonly failed: boolean;
}

/**
 * The prayer and book texts, built for the user's nusach, place and day (`TextPresenterViewModel.GenerateContentAsync`
 * and the static text providers in C#).
 */
export interface PrayersManager {
    /** Whether the text exists in the user's nusach (Arvit, for example, has no Baladi version). */
    hasText(textName: string): boolean;
    /** Builds a text. `parameter` selects the part of a book, such as which Psalms. Throws when the text doesn't exist. */
    generate(textName: string, parameter?: string): Promise<GeneratedText>;
    /** The texts and settings, for screens that compose their own text (Me'ein Shalosh, Psalms). */
    getContentContext(): Promise<ContentContext>;
}
export const PrayersManager = Symbol.for('PrayersManager');
