import { useEffect, useRef } from 'react';

declare global {
    interface Window {
        /**
         * Called by the Android activity on the system back, before it goes back through the pages. Returns true when an
         * open drawer or dialog took the back and closed itself.
         */
        handleBackButton?: () => boolean;
    }
}

/** The open overlays that close on back, the last opened first. */
const handlers: (() => void)[] = [];

window.handleBackButton = () => {
    const handler = handlers.at(-1);
    if (!handler) {
        return false;
    }

    handler();
    return true;
};

/** While `active` (a drawer or a dialog is open), the system back calls `onBack` (closes it) instead of leaving the page. */
export const useBackHandler = (active: boolean, onBack: () => void): void => {
    const onBackRef = useRef(onBack);
    onBackRef.current = onBack;

    useEffect(() => {
        if (!active) {
            return;
        }

        const handler = () => onBackRef.current();
        handlers.push(handler);
        return () => {
            handlers.splice(handlers.indexOf(handler), 1);
        };
    }, [active]);
};
