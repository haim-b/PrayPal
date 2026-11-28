/** An expected condition whose message is shown to the user as a notification, not as an error. */
export class NotificationException extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'NotificationException';
    }
}
