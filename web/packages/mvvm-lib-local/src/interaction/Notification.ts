import { InteractionManager, InteractionRequest } from 'mvvm-mobx';

export type NotificationLevel = 'info' | 'warning' | 'error' | 'success';

export class Notification implements InteractionRequest {
    declare title: string;

    /**
     * @param content The message; a string, or a view model on VM-first approach.
     * @param icon The app's own icon reference (halo-fe passes an `IconSource`); the app's default for the level when omitted.
     */
    constructor(readonly content: unknown, readonly level: NotificationLevel, title?: string, readonly icon?: unknown) {
        if (title !== undefined) {
            this.title = title;
        }
    }
}

/** A syntactic-sugar util for raising notifications, the counterpart of `Interact`. */
export class Notify {
    /** Resolves when the notification is closed. */
    static async show(interactionManager: InteractionManager, notification: Notification): Promise<void> {
        await interactionManager.requestInteraction(notification);
    }
}
