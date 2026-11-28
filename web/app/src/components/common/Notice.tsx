import { Alert, CloseButton } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { t } from '../../i18n';

/** A message above a page's content; with `onDismiss`, it has a close button. */
export const Notice = ({
    status = 'info',
    onDismiss,
    children,
}: {
    status?: 'info' | 'warning' | 'error';
    onDismiss?: () => void;
    children: ReactNode;
}) => (
    <Alert.Root status={status} variant={onDismiss ? 'solid' : 'subtle'}>
        <Alert.Indicator />
        <Alert.Description flex="1">{children}</Alert.Description>
        {onDismiss && <CloseButton size="sm" alignSelf="flex-start" aria-label={t('Close')} onClick={onDismiss} />}
    </Alert.Root>
);
