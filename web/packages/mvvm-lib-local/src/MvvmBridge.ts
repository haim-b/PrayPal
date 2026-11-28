import type { ComponentType } from 'react';
import type { IconProps } from '@chakra-ui/react';
import type { NavigateFunction } from 'react-router';
import type { Notification } from './interaction/Notification';

export class MvvmBridge {
    static store: any;
    static navigate: NavigateFunction;
    /** Shows a `Notification` interaction the way the app shows its alerts; set by the app. */
    static showNotification: ((notification: Notification) => void) | undefined;
    /** Resolves an `Action`'s icon name to the app's icon component; set by the app. */
    static getIcon: ((icon: string) => ComponentType<IconProps>) | undefined;

    static get dispatch(): any {//typeof useDispatch {
        return this.store.dispatch;
    }
}
