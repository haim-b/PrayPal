import {
    Button,
    CloseButton,
    createSlotRecipeContext,
    Drawer,
    Flex,
    IconButton,
    Portal,
    Spinner,
    Stack,
    Wrap,
    type HTMLChakraProps,
    type SlotRecipeProps,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ViewModelPresenter } from 'mvvm-lib-local';
import { isTextContent, type Paragraph, type Run as TextRun } from '@praypal/contracts';
import { useEffect, useState } from 'react';
import { t } from '../../../i18n';
import { AppText, PrayerText } from '../../common/AppText';
import { CollapsiblePanel } from '../../common/CollapsiblePanel';
import { Notice } from '../../common/Notice';
import { PageLayout } from '../../common/PageLayout';
import { JumpListIcon } from '../../icons';
import {
    paragraphAnchorId,
    sectionAnchorId,
    type JumpTarget,
    type ReaderItem,
    type ReaderSection,
    type TextReaderViewModel,
} from './TextReaderViewModel';

const reader = createSlotRecipeContext({ key: 'reader' });
const ReaderRoot = reader.withProvider<HTMLDivElement, HTMLChakraProps<'div', SlotRecipeProps<'reader'>>>('div', 'root');
const Section = reader.withContext<HTMLElement, HTMLChakraProps<'section'>>('section', 'section');
const SectionHeading = reader.withContext<HTMLHeadingElement, HTMLChakraProps<'h2'>>('h2', 'heading');
const HeadingButton = reader.withContext<HTMLButtonElement, HTMLChakraProps<'button'>>('button', 'headingButton');
const Items = reader.withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'items');
const Item = reader.withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'item');
const ParagraphTitle = reader.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'title');
const ParagraphSubtitle = reader.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'subtitle');
const Run = reader.withContext<HTMLSpanElement, HTMLChakraProps<'span'> & { 'data-highlighted'?: ''; 'data-bold'?: '' }>(
    'span',
    'run',
);

function scrollToAnchor(anchorId: string): void {
    document.getElementById(anchorId)?.scrollIntoView({ block: 'start' });
}

export const TextReaderView = observer(({ viewModel: vm }: PropsWithViewModel<TextReaderViewModel>) => {
    const [isJumpListOpen, setJumpListOpen] = useState(false);
    const hasJumpList = vm.jumpTargets.length > 0;

    // Open the text at the requested paragraph (the Psalms chapter) once it's shown.
    useEffect(() => {
        if (vm.document && vm.initialAnchorId) {
            scrollToAnchor(vm.initialAnchorId);
        }
    }, [vm, vm.document]);

    const jumpTo = (anchorId: string) => {
        setJumpListOpen(false);
        // After the drawer has closed and given the focus back.
        requestAnimationFrame(() => scrollToAnchor(anchorId));
    };

    return (
        <PageLayout
            viewModel={vm}
            actions={
                hasJumpList && (
                    <IconButton variant="appBar" aria-label={t('JumpToSection')} onClick={() => setJumpListOpen(true)}>
                        <JumpListIcon />
                    </IconButton>
                )
            }
        >
            <ReaderRoot size={vm.useLargeFont ? 'large' : 'regular'}>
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

                {vm.sections.map((section, index) => (
                    <SectionView
                        key={index}
                        section={section}
                        anchorId={sectionAnchorId(index)}
                        onHeadingClick={hasJumpList ? () => setJumpListOpen(true) : undefined}
                    />
                ))}
            </ReaderRoot>

            <JumpList
                open={isJumpListOpen}
                targets={vm.jumpTargets}
                compact={vm.useCompactJumpList}
                title={vm.title}
                onClose={() => setJumpListOpen(false)}
                onJump={jumpTo}
            />
        </PageLayout>
    );
});

interface SectionViewProps {
    section: ReaderSection;
    anchorId: string;
    /** Tapping a heading opens the jump list, as in the Xamarin app. */
    onHeadingClick?: () => void;
}

const SectionView = ({ section, anchorId, onHeadingClick }: SectionViewProps) => (
    <Section id={anchorId}>
        {section.title && (
            <SectionHeading>
                {onHeadingClick ? (
                    <HeadingButton type="button" onClick={onHeadingClick}>
                        {section.title}
                    </HeadingButton>
                ) : (
                    section.title
                )}
            </SectionHeading>
        )}
        <Items>
            {section.items.map((item) => (
                <ReaderItemView key={item.index} item={item} />
            ))}
        </Items>
    </Section>
);

const ReaderItemView = ({ item }: { item: ReaderItem }) => (
    <Item id={paragraphAnchorId(item.index)}>
        <ParagraphView item={item} />
    </Item>
);

const ParagraphText = ({ paragraph, runs }: { paragraph: Paragraph; runs: readonly TextRun[] }) => (
    <PrayerText dir={paragraph.isLtr ? 'ltr' : undefined} align={paragraph.isTextStretched ? 'justify' : 'start'}>
        {runs.map((run, index) => (
            <Run key={index} data-highlighted={run.isHighlighted ? '' : undefined} data-bold={run.isBold ? '' : undefined}>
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
    isTextContent(paragraph.content) ? (
        <ParagraphText paragraph={paragraph} runs={paragraph.content} />
    ) : (
        <ViewModelPresenter viewModel={viewModel} />
    );

const ParagraphView = ({ item }: { item: ReaderItem }) => {
    const { paragraph } = item;
    const isText = isTextContent(paragraph.content);

    if (paragraph.isCollapsible) {
        return (
            // A view model is shown only while the panel is open, so an active-aware one (the compass) runs only then.
            <CollapsiblePanel title={paragraph.title ?? '…'} defaultOpen={paragraph.isExpanded} lazyMount={!isText} unmountOnExit={!isText}>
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
                                    <Button key={target.anchorId} variant="outline" size="sm" minW="3rem" onClick={() => onJump(target.anchorId)}>
                                        {target.shortTitle ?? target.title}
                                    </Button>
                                ))}
                            </Wrap>
                        ) : (
                            <Stack gap="0">
                                {targets.map((target) => (
                                    <Button key={target.anchorId} variant="listItem" onClick={() => onJump(target.anchorId)}>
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
