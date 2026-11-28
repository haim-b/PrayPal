import { BoxProps, Button, Center, Text } from '@chakra-ui/react';
import { translate } from '../Infra/translate';
import { useInjection } from 'inversify-react';
import { Logger } from 'logger-interface';
import React, { ReactNode } from 'react';

interface ErrorBoundaryProps extends BoxProps {
    children: ReactNode;
    /** Shown in place of the failed view; a generic message by default. */
    errorText?: string;
    onBoundaryError?: (error: Error, errorInfo: React.ErrorInfo) => void;
    /** A new value clears a caught error and renders the children again. */
    resetKey?: unknown;
}

/**
 * Keeps a failing view from taking down the views around it: logs the error, and shows a message
 * with a retry in the view's place.
 */
export const ErrorBoundary = (props: ErrorBoundaryProps) => {
    const logger = useInjection<Logger>(Logger);
    return <LoggingErrorBoundary {...props} logger={logger} />;
};

interface ErrorBoundaryState {
    error: Error | null;
}

class LoggingErrorBoundary extends React.Component<ErrorBoundaryProps & { logger: Logger }, ErrorBoundaryState> {
    override state: ErrorBoundaryState = { error: null };

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { error };
    }

    override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        this.props.logger.error(`A view failed to render: ${error.stack ?? error}${errorInfo.componentStack ?? ''}`);
        this.props.onBoundaryError?.(error, errorInfo);
    }

    override componentDidUpdate(previous: ErrorBoundaryProps): void {
        if (this.state.error && previous.resetKey !== this.props.resetKey) {
            this.setState({ error: null });
        }
    }

    override render() {
        const { children, errorText, onBoundaryError: _, resetKey: __, logger: ___, ...boxProps } = this.props;

        if (this.state.error) {
            return (
                <Center h='full' flexDirection='column' gap='0.75rem' p='1rem' data-testid='error-boundary-fallback' {...boxProps}>
                    <Text color='textLightGray' textAlign='center'>
                        {errorText ?? translate('app.common.viewFailed')}
                    </Text>
                    <Button variant='ghost' color='primary' onClick={() => this.setState({ error: null })}>
                        {translate('app.common.tryAgain')}
                    </Button>
                </Center>
            );
        }

        return children;
    }
}
