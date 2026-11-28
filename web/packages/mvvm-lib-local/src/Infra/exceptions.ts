/** Thrown when the current user is no longer authenticated. */
export class UnauthenticatedException extends Error {
    constructor(message = 'Unauthenticated') {
        super(message);
        this.name = 'UnauthenticatedException';
    }
}

/** Thrown when the caller must handle the error itself (it is rethrown, not shown, by `runLongWork`). */
export class AcknowledgementRequiredException extends Error {
    constructor(message = 'Acknowledgement required') {
        super(message);
        this.name = 'AcknowledgementRequiredException';
    }
}
