import { Alert } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A message above a page's content. */
export const Notice = ({ status = 'info', children }: { status?: 'info' | 'warning' | 'error'; children: ReactNode }) => (
    <Alert.Root status={status} variant="subtle">
        <Alert.Indicator />
        <Alert.Description>{children}</Alert.Description>
    </Alert.Root>
);
