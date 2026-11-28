import { Box, Flex, IconButton } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { bindCommand } from 'mvvm-mobx';
import type { ReactNode, Ref } from 'react';
import { t } from '../../i18n';
import { ArrowBackIcon } from '../icons';
import { AppBar, AppBarTitle, AppBarToolbar } from './AppBar';
import type { PageViewModelBase } from './PageViewModelBase';

interface PageLayoutProps {
    viewModel: PageViewModelBase;
    /** Buttons at the end of the header. */
    actions?: ReactNode;
    /** The element that scrolls the content, for a virtualized list. */
    scrollRef?: Ref<HTMLDivElement>;
    children: ReactNode;
}

/** A page opened from a tab: a header with a back button and the title, over the page's scrolling content. */
export const PageLayout = observer(({ viewModel, actions, scrollRef, children }: PageLayoutProps) => (
    <Flex direction="column" h="full">
        <AppBar>
            <AppBarToolbar>
                <IconButton variant="appBar" aria-label={t('Back')} {...bindCommand(viewModel.goBackCommand)}>
                    <ArrowBackIcon />
                </IconButton>
                <AppBarTitle>{viewModel.title}</AppBarTitle>
                {actions}
            </AppBarToolbar>
        </AppBar>
        <ScrollArea ref={scrollRef}>{children}</ScrollArea>
    </Flex>
));

/** The part of a page under its bar, scrolling on its own. */
export const ScrollArea = ({ ref, children }: { ref?: Ref<HTMLDivElement>; children: ReactNode }) => (
    <Box ref={ref} flex="1" minH="0" h="full" overflowY="auto" css={{ WebkitOverflowScrolling: 'touch' }}>
        {children}
    </Box>
);

/** Content width and padding for pages that aren't a full-width list. */
export const PageContent = ({ children }: { children: ReactNode }) => (
    <Box maxW="page" mx="auto" px="4" pt="4" pb="calc(1rem + env(safe-area-inset-bottom))">
        {children}
    </Box>
);

/** Content width for full-width lists. */
export const ListContent = ({ children }: { children: ReactNode }) => (
    <Box maxW="page" mx="auto">
        {children}
    </Box>
);
