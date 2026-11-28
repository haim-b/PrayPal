import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { t } from '../../i18n';
import { RefreshIcon } from '../icons';

/** How far the indicator must be pulled, in pixels, for letting go to refresh. */
export const PULL_THRESHOLD = 64;
/** The indicator stops growing here. */
const MAX_PULL = 96;
/** Before this much movement, the drag's direction isn't known yet. */
const DIRECTION_SLOP = 10;

/** The indicator's height for a finger that moved `dy` pixels down: half the distance, with a cap. */
export function pullOffset(dy: number): number {
    return dy <= 0 ? 0 : Math.min(MAX_PULL, dy / 2);
}

interface PullStart {
    readonly x: number;
    readonly y: number;
}

/**
 * A scrolling area that refreshes when pulled down from its top, like the Xamarin `RefreshView`.
 * Only a mostly vertical drag that starts at the top counts, so the tabs' sideways swipe and normal scrolling
 * are left alone.
 */
export const PullToRefreshArea = ({ onRefresh, children }: { onRefresh: () => Promise<void>; children: ReactNode }) => {
    const scroller = useRef<HTMLDivElement>(null);
    const start = useRef<PullStart | undefined>(undefined);
    const [offset, setOffset] = useState(0);
    const [isPulling, setIsPulling] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const reset = () => {
        start.current = undefined;
        setIsPulling(false);
        setOffset(0);
    };

    const onTouchStart = (event: TouchEvent) => {
        const touch = event.touches[0];
        const atTop = (scroller.current?.scrollTop ?? 0) <= 0;
        start.current = event.touches.length === 1 && atTop && !isRefreshing ? { x: touch.clientX, y: touch.clientY } : undefined;
    };

    const onTouchMove = (event: TouchEvent) => {
        const from = start.current;
        if (!from) {
            return;
        }
        if (event.touches.length > 1) {
            reset();
            return;
        }

        const touch = event.touches[0];
        const dx = touch.clientX - from.x;
        const dy = touch.clientY - from.y;

        if (!isPulling) {
            if (Math.abs(dx) < DIRECTION_SLOP && Math.abs(dy) < DIRECTION_SLOP) {
                return;
            }
            // Sideways is a tab swipe, upwards is scrolling: neither is a pull.
            if (dy <= 0 || Math.abs(dx) >= Math.abs(dy)) {
                start.current = undefined;
                return;
            }
            setIsPulling(true);
        }

        setOffset(pullOffset(dy));
    };

    const onTouchEnd = async () => {
        const shouldRefresh = isPulling && offset >= PULL_THRESHOLD;
        start.current = undefined;
        setIsPulling(false);

        if (!shouldRefresh) {
            setOffset(0);
            return;
        }

        setOffset(PULL_THRESHOLD);
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
            setOffset(0);
        }
    };

    const ready = offset >= PULL_THRESHOLD;

    return (
        <Box
            ref={scroller}
            flex="1"
            minH="0"
            h="full"
            overflowY="auto"
            css={{ WebkitOverflowScrolling: 'touch', overscrollBehaviorY: 'contain' }}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={() => void onTouchEnd()}
            onTouchCancel={reset}
        >
            <Flex
                aria-live="polite"
                align="center"
                justify="center"
                gap="2"
                overflow="hidden"
                color="fg.muted"
                fontSize="sm"
                style={{ height: offset, transition: isPulling ? 'none' : 'height 0.2s ease-out' }}
            >
                {isRefreshing ? (
                    <Spinner size="sm" aria-label={t('LoadingText')} />
                ) : (
                    offset > 0 && (
                        <>
                            <RefreshIcon style={{ transform: `rotate(${(offset / PULL_THRESHOLD) * 180}deg)` }} />
                            <Text>{t(ready ? 'ReleaseToRefresh' : 'PullToRefresh')}</Text>
                        </>
                    )
                )}
            </Flex>
            {children}
        </Box>
    );
};
