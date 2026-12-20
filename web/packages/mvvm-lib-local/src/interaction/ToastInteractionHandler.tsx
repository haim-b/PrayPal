import {
  Badge,
  Box,
  Button,
  chakra,
  createToaster,
  Flex,
  IconProps,
  Portal,
  Toast,
  Toaster,
  useLocaleContext,
  useToastStyles,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { ViewModelPresenter } from '../ViewModelPresenter';
import { Notification } from './Notification';
import { InteractionRequest } from 'mvvm-mobx';
import { ComponentType, useEffect, useMemo, useRef } from 'react';
import { IconSource, IconSourceType } from '../IconSource';
import { KnownIcons } from '../KnownIcons';
import { MultipleConcurrentInteractionManager } from './MultipleConcurrentInteractionManager';

type ToastSize = 'regular' | 'compact';
type ToastSource = 'live' | 'replay';
type ToastPlacement = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end';

/** As in fe, a new toast beyond this many closes the oldest one. */
const MAX_VISIBLE_TOASTS: Record<ToastSize, number> = { regular: 5, compact: 3 };

/** The toaster mirrors start and end for RTL and then places them with logical insets, mirroring them a second time. */
const mirrored = (placement: ToastPlacement): ToastPlacement =>
  placement.endsWith('start')
    ? (placement.replace('start', 'end') as ToastPlacement)
    : (placement.replace('end', 'start') as ToastPlacement);

const DEFAULT_NOTIFICATION_ICON = IconSource.fromKnownIcon(KnownIcons.Warning);

/** The app's icons, which this package does not ship. */
export interface ToastIcons {
  close: ComponentType<IconProps>;
  fromSource: (source: IconSource<IconSourceType>) => ComponentType<IconProps>;
}

interface ToastInteractionHandlerProps {
  interactionManager: MultipleConcurrentInteractionManager;
  icons: ToastIcons;
  placement?: ToastPlacement;
  /**
   * Shows the toasts inside the nearest parent instead of the whole window. The parent clips them and must be
   * positioned; the toaster's fixed position is taken relative to the box this renders.
   */
  isContained?: boolean;
  size?: ToastSize;
  source?: ToastSource;
  /** A short label on every toast, such as one telling a replayed alert from a live one. */
  marker?: string;
}

/** Shows every pending interaction of `interactionManager` as a toast, and answers it when the toast closes. */
export const ToastInteractionHandler = observer(
  ({
    interactionManager,
    icons,
    placement = 'top-start',
    isContained = false,
    size = 'regular',
    source = 'live',
    marker,
  }: ToastInteractionHandlerProps) => {
    const { pendingRequests } = interactionManager;
    const isRtl = useLocaleContext().dir === 'rtl';
    const toasterPlacement = isRtl ? mirrored(placement) : placement;
    const shownIds = useRef(new Set<number>());
    /** Shown and not yet closed for room, oldest first. */
    const visibleIds = useRef<number[]>([]);
    const offset = isContained ? '0.75rem' : '4.5rem'; // 52px + 20px
    /** fe's `ToastMessage` timing and corner. */
    const toaster = useMemo(
      () =>
        createToaster({
          placement: toasterPlacement,
          duration: 6000,
          removeDelay: 500, // the slide-out in the toast recipe
          pauseOnPageIdle: true,
          offsets: offset,
        }),
      [toasterPlacement, offset]
    );
    const maxVisible = MAX_VISIBLE_TOASTS[size];

    /** The toaster the shown ids belong to; a new one, as for a new direction, shows every pending request again. */
    const shownBy = useRef(toaster);

    useEffect(() => {
      if (shownBy.current !== toaster) {
        shownBy.current = toaster;
        shownIds.current.clear();
        visibleIds.current = [];
      }
      const pendingIds = new Set(pendingRequests.map(({ id }) => id));
      for (const id of shownIds.current) {
        // Answered: closed, or answered through one of its responses while still on screen.
        if (!pendingIds.has(id)) {
          shownIds.current.delete(id);
          visibleIds.current = visibleIds.current.filter((visibleId) => visibleId !== id);
          toaster.dismiss(String(id));
        }
      }
      for (const { id, request } of pendingRequests) {
        if (!shownIds.current.has(id)) {
          shownIds.current.add(id);
          visibleIds.current.push(id);
          toaster.create({
            id: String(id),
            meta: { request },
            onStatusChange: ({ status }) => {
              if (status === 'dismissing') {
                visibleIds.current = visibleIds.current.filter((visibleId) => visibleId !== id);
              } else if (status === 'unmounted') {
                interactionManager.respond(id);
              }
            },
          });
        }
      }
      while (visibleIds.current.length > maxVisible) {
        toaster.dismiss(String(visibleIds.current.shift()));
      }
    }, [pendingRequests, interactionManager, toaster, maxVisible]);

    // The group is pinned only on its placement's side and the toasts are positioned in it, so without the other
    // side it has no width, and a full-width toast shrinks to its border: a thin line on the screen.
    const toasts = (
      <Toaster toaster={toaster} insetInline={offset}>
        {(toast) => (
          <ToastContent
            request={toast.meta?.request as InteractionRequest}
            icons={icons}
            size={size}
            source={source}
            marker={marker}
            onDismiss={() => toaster.dismiss(toast.id)}
            onRespond={(responseId) => interactionManager.respond(Number(toast.id), responseId)}
          />
        )}
      </Toaster>
    );

    return isContained ? (
      <Box position="absolute" inset={0} overflow="hidden" pointerEvents="none" transform="translateZ(0)">
        <Box pointerEvents="auto">{toasts}</Box>
      </Box>
    ) : (
      <Portal>{toasts}</Portal>
    );
  }
);

interface ToastContentProps {
  request: InteractionRequest;
  icons: ToastIcons;
  size: ToastSize;
  source: ToastSource;
  marker?: string;
  onDismiss: () => void;
  onRespond: (responseId: string) => void;
}

const ToastContent = ({ request, icons, size, source, marker, onDismiss, onRespond }: ToastContentProps) => {
  const notification = request instanceof Notification ? request : undefined;
  const isCompact = size === 'compact';

  return (
    <Toast.Root
      onClick={onDismiss}
      size={size}
      source={source}
      maxW={isCompact ? 'xs' : 'sm'}
      data-testid={marker ? 'replay-toast' : undefined}
    >
      {notification && <LevelIndicator notification={notification} icons={icons} />}
      <Flex
        align="center"
        gap={isCompact ? '0.375rem' : '0.5rem'}
        py={isCompact ? '0.5rem' : '0.625rem'}
        ps={notification ? 0 : '0.625rem'}
        pe={isCompact ? '0.5rem' : '0.625rem'}
      >
        {marker && (
          <Badge size="xs" flexShrink={0}>
            {marker}
          </Badge>
        )}
        {request.title && (
          <Toast.Title>
            <ViewModelPresenter viewModel={request.title} />
          </Toast.Title>
        )}
        {request.content != null && (
          <Toast.Description>
            <ViewModelPresenter viewModel={request.content} />
          </Toast.Description>
        )}
        {request.responses?.map((response) => (
          <Toast.ActionTrigger key={response.id} asChild>
            <Button
              size="xs"
              variant="secondary"
              onClick={(event) => {
                event.stopPropagation();
                response.command?.execute();
                onRespond(response.id);
              }}
            >
              {response.title}
            </Button>
          </Toast.ActionTrigger>
        ))}
        <Toast.CloseTrigger>
          <icons.close fontSize={isCompact ? '0.5625rem' : '0.625rem'} />
        </Toast.CloseTrigger>
      </Flex>
    </Toast.Root>
  );
};

/** The start-side strip, colored by the level; a notification without its own icon gets fe's default. */
const LevelIndicator = ({ notification, icons }: { notification: Notification; icons: ToastIcons }) => {
  const styles = useToastStyles();
  const source = notification.icon instanceof IconSource ? notification.icon : DEFAULT_NOTIFICATION_ICON;
  const Icon = icons.fromSource(source as IconSource<IconSourceType>);

  return (
    <chakra.div css={styles.indicator} data-level={notification.level}>
      <Icon fontSize="1.5rem" />
    </chakra.div>
  );
};
