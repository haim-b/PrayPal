import {
    Box,
    Button,
    CloseButton,
    createSlotRecipeContext,
    Dialog,
    Drawer,
    Flex,
    IconButton,
    Portal,
    Spinner,
    Stack,
    Switch,
    Wrap,
    type HTMLChakraProps,
    type SlotRecipeProps,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ViewModelPresenter } from 'mvvm-lib-local';
import { isTextContent, PrayingMode, type Paragraph, type Run as TextRun } from '@praypal/contracts';
import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/react-virtual';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { t, tf } from '../../../i18n';
import { toCssTextSize } from '../../../managers/settings/text-size';
import { AppText, PrayerText } from '../../common/AppText';
import { Choice } from '../../common/Choice';
import { CollapsiblePanel } from '../../common/CollapsiblePanel';
import { Notice } from '../../common/Notice';
import { PageLayout } from '../../common/PageLayout';
import { useBackHandler } from '../../common/useBackHandler';
import { CompassIcon, JumpListIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon } from '../../icons';
import type { CompassViewModel } from '../prayer-direction/CompassViewModel';
import { useAutoScroll } from './auto-scroll';
import { usePinchTextSize } from './pinch-text-size';
import { findActiveHeading, toReaderRows, type ReaderRow } from './reader-rows';
import { sectionAnchorId, type JumpTarget, type ReaderItem, type TextReaderViewModel } from './TextReaderViewModel';

const reader = createSlotRecipeContext({ key: 'reader' });
const ReaderRoot = reader.withProvider<HTMLDivElement, HTMLChakraProps<'div', SlotRecipeProps<'reader'>>>('div', 'root');
const SectionHeading = reader.withContext<HTMLHeadingElement, HTMLChakraProps<'h2'>>('h2', 'heading');
const HeadingButton = reader.withContext<HTMLButtonElement, HTMLChakraProps<'button'>>('button', 'headingButton');
const Item = reader.withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'item');
const ParagraphTitle = reader.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'title');
const ParagraphSubtitle = reader.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'subtitle');
const Run = reader.withContext<
    HTMLSpanElement,
    HTMLChakraProps<'span'> & { 'data-highlighted'?: ''; 'data-bold'?: ''; 'data-instruction'?: '' }
>('span', 'run');

/** Rows are measured as they appear; these are only the first guesses. */
const ESTIMATED_HEADING_HEIGHT = 48;
const ESTIMATED_ITEM_HEIGHT = 160;
/** Rows rendered beyond each edge of the screen, so a fast fling doesn't show blank space. */
const OVERSCAN = 6;
/** Frames to keep correcting a jump while the rows around the target are measured. */
const JUMP_SETTLE_FRAMES = 4;

const rowStyle: CSSProperties = { position: 'absolute', top: 0, insetInlineStart: 0, width: '100%' };
// The band covers the section's paragraphs, so only the heading in it takes taps.
const bandStyle: CSSProperties = {
    position: 'absolute',
    insetInlineStart: 0,
    width: '100%',
    zIndex: 1,
    pointerEvents: 'none',
};
const stickyHeadingStyle: CSSProperties = { position: 'sticky', top: 0, pointerEvents: 'auto' };

export const TextReaderView = observer(({ viewModel: vm }: PropsWithViewModel<TextReaderViewModel>) => {
    const [isJumpListOpen, setJumpListOpen] = useState(false);
    const [isPrayerDirectionOpen, setPrayerDirectionOpen] = useState(false);
    const hasJumpList = vm.jumpTargets.length > 0;
    const openJumpList = hasJumpList ? () => setJumpListOpen(true) : undefined;
    // The system back closes the jump list or the prayer direction, and leaves the prayer only when neither is open.
    useBackHandler(isJumpListOpen, () => setJumpListOpen(false));
    useBackHandler(isPrayerDirectionOpen, () => setPrayerDirectionOpen(false));

    const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const [scrollMargin, setScrollMargin] = useState(0);

    const { rows, indexByAnchor, headingIndexes } = useMemo(
        () => toReaderRows(vm.sections, vm.repetitionSections),
        [vm.sections, vm.repetitionSections],
    );

    // A collapsible paragraph's row unmounts when scrolled away, so whether it is open is kept here.
    const [openPanels, setOpenPanels] = useState<ReadonlyMap<number, boolean>>(new Map());
    const setPanelOpen = useCallback((index: number, open: boolean) => setOpenPanels((current) => new Map(current).set(index, open)), []);
    useEffect(() => setOpenPanels(new Map()), [vm.sections]);

    // The heading of the section at the top of the screen stays rendered, to stick there (TanStack's sticky rows).
    const rangeExtractor = useCallback(
        (range: Range) => {
            const activeHeading = findActiveHeading(headingIndexes, range.startIndex);
            const indexes = new Set(defaultRangeExtractor(range));
            if (activeHeading !== undefined) {
                indexes.add(activeHeading);
            }
            return [...indexes].sort((a, b) => a - b);
        },
        [headingIndexes],
    );
    // Where each section ends: at the next heading.
    const nextHeading = useMemo(() => new Map(headingIndexes.slice(0, -1).map((index, i) => [index, headingIndexes[i + 1]])), [headingIndexes]);

    const virtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => scrollElement,
        estimateSize: (index) => (rows[index].kind === 'heading' ? ESTIMATED_HEADING_HEIGHT : ESTIMATED_ITEM_HEIGHT),
        getItemKey: (index) => rows[index].key,
        overscan: OVERSCAN,
        scrollMargin,
        rangeExtractor,
    });

    // The list starts below the message and the loading indicator, which scroll with it.
    useLayoutEffect(() => {
        const list = listRef.current;
        if (list && scrollElement) {
            const top = list.getBoundingClientRect().top - scrollElement.getBoundingClientRect().top + scrollElement.scrollTop;
            setScrollMargin(Math.round(top));
        }
    }, [scrollElement, vm.message, vm.isLoading, vm.textSize, rows]);

    const scrollToAnchor = useCallback(
        (anchorId: string) => {
            const index = indexByAnchor.get(anchorId);
            if (index === undefined) {
                return;
            }

            virtualizer.scrollToIndex(index, { align: 'start' });
            const row = rows[index];
            if (row.kind !== 'item') {
                // A heading at the top is the sticky one, so the virtualizer's own position is the right one.
                return;
            }

            // A paragraph: once it is rendered and the rows around it measured, let the browser place it, which
            // keeps the room for the sticky heading (the row's scroll-margin-top).
            let frames = 0;
            const settle = () => {
                // The row's own id: an untitled section's anchor leads to its first paragraph.
                document.getElementById(row.anchorId)?.scrollIntoView({ block: 'start' });
                if (++frames < JUMP_SETTLE_FRAMES) {
                    requestAnimationFrame(settle);
                }
            };
            requestAnimationFrame(settle);
        },
        [indexByAnchor, rows, virtualizer],
    );

    // Open the text at the requested paragraph (the Psalms chapter) once it's shown.
    const initialAnchorId = vm.initialAnchorId;
    useEffect(() => {
        if (scrollElement && rows.length > 0 && initialAnchorId) {
            scrollToAnchor(initialAnchorId);
        }
        // Only when the text first appears, not on every change of the jump function or of the rows shown.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scrollElement, vm.sections, initialAnchorId]);

    // The repetition starts from the Amida's first blessing, and so does the silent prayer when going back to it.
    const anchorAfterRowsChange = useRef<string | undefined>(undefined);
    const setRepetition = (sectionIndex: number, isOn: boolean) => {
        anchorAfterRowsChange.current = sectionAnchorId(sectionIndex);
        // The panels start again as the mode has them: open in the repetition, closed in the silent prayer.
        const indexes = new Set(vm.sections[sectionIndex].items.map((item) => item.index));
        setOpenPanels((current) => new Map([...current].filter(([index]) => !indexes.has(index))));
        vm.setRepetition(sectionIndex, isOn);
    };
    useEffect(() => {
        if (anchorAfterRowsChange.current) {
            scrollToAnchor(anchorAfterRowsChange.current);
            anchorAfterRowsChange.current = undefined;
        }
    }, [rows, scrollToAnchor]);

    usePinchTextSize({
        scrollElement,
        virtualizer,
        isHeading: (index) => rows[index]?.kind === 'heading',
        isEnabled: vm.canPinchTextSize,
        textSize: vm.textSize,
        onChange: vm.setTextSize,
        onEnd: vm.saveTextSize,
    });

    useAutoScroll({
        scrollElement,
        textElement: listRef,
        // It waits while something covers the text.
        isRunning: vm.isAutoScrolling && !isJumpListOpen && !isPrayerDirectionOpen,
        speed: vm.autoScrollSpeed,
        onEnd: () => vm.setAutoScrolling(false),
    });

    const jumpTo = (anchorId: string) => {
        setJumpListOpen(false);
        // After the drawer has closed and given the focus back.
        requestAnimationFrame(() => scrollToAnchor(anchorId));
    };

    return (
        <PageLayout
            viewModel={vm}
            scrollRef={setScrollElement}
            actions={
                <>
                    {rows.length > 0 && (
                        <IconButton
                            variant="appBar"
                            aria-label={t(vm.isAutoScrolling ? 'StopAutoScroll' : 'StartAutoScroll')}
                            onClick={() => vm.setAutoScrolling(!vm.isAutoScrolling)}
                        >
                            {vm.isAutoScrolling ? <PauseIcon /> : <PlayIcon />}
                        </IconButton>
                    )}
                    {vm.hasPrayerDirection && (
                        <IconButton variant="appBar" aria-label={t('PrayingDirectionTitle')} onClick={() => setPrayerDirectionOpen(true)}>
                            <CompassIcon />
                        </IconButton>
                    )}
                    {hasJumpList && (
                        <IconButton variant="appBar" aria-label={t('JumpToSection')} onClick={() => setJumpListOpen(true)}>
                            <JumpListIcon />
                        </IconButton>
                    )}
                </>
            }
        >
            <ReaderRoot style={{ fontSize: toCssTextSize(vm.textSize) }}>
                {vm.message && (
                    <Stack pt="4">
                        <Notice status={vm.message.level}>{vm.message.text}</Notice>
                    </Stack>
                )}

                {vm.isLoading && (
                    <Flex justify="center" align="center" gap="3" py="12">
                        <Spinner />
                        <AppText variant="muted">{t('LoadingText')}</AppText>
                    </Flex>
                )}

                {vm.hasPrayingModes && vm.document && <PrayingModeControls vm={vm} />}

                <Box ref={listRef} position="relative" style={{ height: virtualizer.getTotalSize() }}>
                    {virtualizer.getVirtualItems().map((virtualRow) => {
                        const row = rows[virtualRow.index];
                        const top = virtualRow.start - scrollMargin;
                        // Every Kadish Yatom opens and closes together, as the user last left it.
                        const isKadishYatom = row.kind === 'item' && !!row.item.paragraph.isKadishYatom;
                        const isPanelOpen = row.kind === 'item' ? openPanels.get(row.item.index) : undefined;
                        const content = (
                            <RowView
                                row={row}
                                onHeadingClick={openJumpList}
                                isPanelOpen={isKadishYatom ? vm.isKadishYatomOpen : isPanelOpen}
                                onPanelOpenChange={isKadishYatom ? (_, open) => vm.setKadishYatomOpen(open) : setPanelOpen}
                                onRepetitionChange={setRepetition}
                            />
                        );

                        if (row.kind === 'heading') {
                            // A band over the whole section, with the heading sticky inside it: the browser keeps the
                            // heading at the top while the section scrolls, and the next section's heading pushes it
                            // off, in step with the native scroll (no re-render decides when it switches).
                            const next = nextHeading.get(virtualRow.index);
                            const end = next === undefined ? virtualizer.getTotalSize() : virtualizer.measurementsCache[next].start - scrollMargin;
                            return (
                                <div key={virtualRow.key} style={{ ...bandStyle, top, height: Math.max(end - top, virtualRow.size) }}>
                                    <div data-index={virtualRow.index} ref={virtualizer.measureElement} style={stickyHeadingStyle}>
                                        {content}
                                    </div>
                                </div>
                            );
                        }

                        return (
                            <div
                                key={virtualRow.key}
                                data-index={virtualRow.index}
                                ref={virtualizer.measureElement}
                                style={{ ...rowStyle, transform: `translateY(${top}px)` }}
                            >
                                {content}
                            </div>
                        );
                    })}
                </Box>

                {/* Pinned to the bottom while the text scrolls. */}
                {(vm.isAutoScrolling || vm.shmaReminder.notice) && (
                    <Stack position="sticky" bottom="calc(1rem + env(safe-area-inset-bottom))" pt="4" gap="3" zIndex="2" pointerEvents="none">
                        {vm.isAutoScrolling && <AutoScrollControls vm={vm} />}
                        {/* In Shacharit, near the end of the time for Shma (issue #63). */}
                        {vm.shmaReminder.notice && (
                            <Box pointerEvents="auto">
                                <Notice status="warning" onDismiss={() => vm.shmaReminder.dismiss()}>
                                    {vm.shmaReminder.notice}
                                </Notice>
                            </Box>
                        )}
                    </Stack>
                )}
            </ReaderRoot>

            <JumpList
                open={isJumpListOpen}
                targets={vm.jumpTargets}
                compact={vm.useCompactJumpList}
                title={vm.title}
                onClose={() => setJumpListOpen(false)}
                onJump={jumpTo}
            />

            <PrayerDirectionDialog open={isPrayerDirectionOpen} compass={vm.compass} onClose={() => setPrayerDirectionOpen(false)} />
        </PageLayout>
    );
});

/** How the user prays (issue #70), above the text. */
const PrayingModeControls = observer(({ vm }: { vm: TextReaderViewModel }) => (
    <Stack gap="3" pt="4" pb="2" fontSize="md">
        <Choice<`${PrayingMode}`>
            label={t('PrayingModeLabel')}
            value={`${vm.prayingMode}`}
            options={[
                { value: `${PrayingMode.Regular}`, label: t('PrayingModeRegular') },
                { value: `${PrayingMode.Chazan}`, label: t('PrayingModeChazan') },
                { value: `${PrayingMode.Alone}`, label: t('PrayingModeAlone') },
            ]}
            onChange={(value) => vm.setPrayingMode(Number(value))}
        />
        <Switch.Root
            checked={vm.isInMourningHouse}
            onCheckedChange={(e) => vm.setIsInMourningHouse(e.checked)}
            display="flex"
            justifyContent="space-between"
            gap="4"
        >
            <Switch.HiddenInput />
            <Switch.Label>{t('InMourningHouse')}</Switch.Label>
            <Switch.Control>
                <Switch.Thumb />
            </Switch.Control>
        </Switch.Root>
    </Stack>
));

/** The speed of the auto scrolling (issue #62), over the text. */
const AutoScrollControls = observer(({ vm }: { vm: TextReaderViewModel }) => (
    <Flex
        alignSelf="center"
        align="center"
        gap="1"
        p="1"
        rounded="full"
        borderWidth="1px"
        bg="bg.panel"
        shadow="md"
        pointerEvents="auto"
    >
        <IconButton
            variant="ghost"
            rounded="full"
            aria-label={t('ScrollSlower')}
            disabled={!vm.canScrollSlower}
            onClick={() => vm.changeAutoScrollSpeed(-1)}
        >
            <MinusIcon />
        </IconButton>
        <Box minW="5.5rem" textAlign="center" fontSize="md" aria-live="polite">
            {tf('AutoScrollSpeed', vm.autoScrollSpeed)}
        </Box>
        <IconButton
            variant="ghost"
            rounded="full"
            aria-label={t('ScrollFaster')}
            disabled={!vm.canScrollFaster}
            onClick={() => vm.changeAutoScrollSpeed(1)}
        >
            <PlusIcon />
        </IconButton>
    </Flex>
));

interface RowViewProps {
    row: ReaderRow;
    /** Tapping a heading opens the jump list, as in the Xamarin app. */
    onHeadingClick?: () => void;
    /** For a collapsible paragraph: whether the user opened it (undefined: as the text says). */
    isPanelOpen: boolean | undefined;
    onPanelOpenChange: (index: number, open: boolean) => void;
    onRepetitionChange: (sectionIndex: number, isOn: boolean) => void;
}

const RowView = ({ row, onHeadingClick, isPanelOpen, onPanelOpenChange, onRepetitionChange }: RowViewProps) => {
    if (row.kind === 'heading') {
        return (
            // The row itself sticks; the heading's own sticky position has no room to work in it.
            <SectionHeading id={row.anchorId} position="relative" mb="0">
                {onHeadingClick ? (
                    <HeadingButton type="button" onClick={onHeadingClick}>
                        {row.title}
                    </HeadingButton>
                ) : (
                    row.title
                )}
            </SectionHeading>
        );
    }

    if (row.kind === 'repetition') {
        return (
            <Flex justify="center" pt={row.isOn ? '3' : undefined} pb="1.5em">
                <Button variant="outline" data-ripple onClick={() => onRepetitionChange(row.sectionIndex, !row.isOn)}>
                    {t(row.isOn ? 'EndRepetition' : 'StartRepetition')}
                </Button>
            </Flex>
        );
    }

    // The Kdusha, Modim DeRabanan and Birkat Cohanim, closed in the silent prayer, are open in the repetition; a Kadish isn't.
    const isOpenedByRepetition = row.isInRepetition && row.item.paragraph.part !== 'kadish';

    // The gaps the section's flex column used to give: room under the heading, and between paragraphs.
    return (
        <Item id={row.anchorId} pt={row.isFirstInSection ? '3' : undefined} pb="1.5em">
            <ParagraphView item={row.item} isPanelOpen={isPanelOpen ?? (isOpenedByRepetition || undefined)} onPanelOpenChange={onPanelOpenChange} />
        </Item>
    );
};

const ParagraphText = ({ paragraph, runs }: { paragraph: Paragraph; runs: readonly TextRun[] }) => (
    <PrayerText dir={paragraph.isLtr ? 'ltr' : undefined} align={paragraph.isTextStretched ? 'justify' : 'start'}>
        {runs.map((run, index) => (
            <Run
                key={index}
                data-highlighted={run.isHighlighted ? '' : undefined}
                data-bold={run.isBold ? '' : undefined}
                data-instruction={run.isInstruction ? '' : undefined}
            >
                {run.text}
            </Run>
        ))}
    </PrayerText>
);

/**
 * The paragraph's text, or a special paragraph's view model shown with the View registered for its class (implicit
 * data templating, Xamarin's `SpanContentTemplateSelector`).
 */
const ParagraphContent = ({ item: { paragraph, viewModel } }: { item: ReaderItem }) =>
    isTextContent(paragraph.content) ? <ParagraphText paragraph={paragraph} runs={paragraph.content} /> : <ViewModelPresenter viewModel={viewModel} />;

interface ParagraphViewProps {
    item: ReaderItem;
    isPanelOpen: boolean | undefined;
    onPanelOpenChange: (index: number, open: boolean) => void;
}

const ParagraphView = ({ item, isPanelOpen, onPanelOpenChange }: ParagraphViewProps) => {
    const { paragraph } = item;
    const isText = isTextContent(paragraph.content);

    if (paragraph.isCollapsible) {
        return (
            // A view model is shown only while the panel is open, so an active-aware one (the compass) runs only then.
            <CollapsiblePanel
                title={paragraph.title ?? '…'}
                open={isPanelOpen ?? !!paragraph.isExpanded}
                onOpenChange={(open) => onPanelOpenChange(item.index, open)}
                lazyMount={!isText}
                unmountOnExit={!isText}
            >
                {paragraph.subtitle && <ParagraphSubtitle>{paragraph.subtitle}</ParagraphSubtitle>}
                <ParagraphContent item={item} />
            </CollapsiblePanel>
        );
    }

    return (
        <>
            {/* A view model shows its own title (the tefillin mirror). */}
            {isText && paragraph.title && <ParagraphTitle>{paragraph.title}</ParagraphTitle>}
            {paragraph.subtitle && <ParagraphSubtitle>{paragraph.subtitle}</ParagraphSubtitle>}
            <ParagraphContent item={item} />
        </>
    );
};

interface JumpListProps {
    open: boolean;
    targets: readonly JumpTarget[];
    /** A grid of short titles (Psalms). */
    compact: boolean;
    title: string;
    onClose: () => void;
    onJump: (anchorId: string) => void;
}

/** The sections to jump to (the Xamarin popup over the text). */
const JumpList = ({ open, targets, compact, title, onClose, onJump }: JumpListProps) => (
    <Drawer.Root open={open} onOpenChange={(e) => !e.open && onClose()} placement="end" size="sm">
        <Portal>
            <Drawer.Backdrop />
            <Drawer.Positioner>
                <Drawer.Content>
                    <Drawer.Header>
                        <Drawer.Title>{title}</Drawer.Title>
                    </Drawer.Header>
                    <Drawer.Body px="2" pb="calc(1rem + env(safe-area-inset-bottom))">
                        {compact ? (
                            <Wrap gap="2" justify="center">
                                {targets.map((target) => (
                                    <Button key={target.anchorId} variant="outline" size="sm" minW="3rem" data-ripple onClick={() => onJump(target.anchorId)}>
                                        {target.shortTitle ?? target.title}
                                    </Button>
                                ))}
                            </Wrap>
                        ) : (
                            <Stack gap="0">
                                {targets.map((target) => (
                                    <Button key={target.anchorId} variant="listItem" data-ripple onClick={() => onJump(target.anchorId)}>
                                        {target.title}
                                    </Button>
                                ))}
                            </Stack>
                        )}
                    </Drawer.Body>
                    <Drawer.CloseTrigger asChild>
                        <CloseButton size="sm" aria-label={t('Close')} />
                    </Drawer.CloseTrigger>
                </Drawer.Content>
            </Drawer.Positioner>
        </Portal>
    </Drawer.Root>
);

interface PrayerDirectionDialogProps {
    open: boolean;
    compass: CompassViewModel;
    onClose: () => void;
}

/**
 * The prayer direction, over the prayer (issue #60). The compass runs only while the dialog shows it: the presenter
 * makes it active.
 */
const PrayerDirectionDialog = ({ open, compass, onClose }: PrayerDirectionDialogProps) => (
    <Dialog.Root open={open} onOpenChange={(e) => !e.open && onClose()} placement="center" size="xs" lazyMount unmountOnExit>
        <Portal>
            <Dialog.Backdrop />
            <Dialog.Positioner>
                <Dialog.Content mx="4">
                    <Dialog.Header>
                        <Dialog.Title>{t('PrayingDirectionTitle')}</Dialog.Title>
                    </Dialog.Header>
                    <Dialog.Body pb="6">
                        <ViewModelPresenter viewModel={compass} />
                    </Dialog.Body>
                    <Dialog.CloseTrigger asChild>
                        <CloseButton size="sm" />
                    </Dialog.CloseTrigger>
                </Dialog.Content>
            </Dialog.Positioner>
        </Portal>
    </Dialog.Root>
);
