import { Box, createSlotRecipeContext, Flex, Heading, IconButton, type HTMLChakraProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ItemsListView } from '../../common/ItemsListView';
import { Notice } from '../../common/Notice';
import { bindCommand } from 'mvvm-mobx';
import { t } from '../../../i18n';
import { ListContent } from '../../common/PageLayout';
import { PullToRefreshArea } from '../../common/PullToRefresh';
import { RefreshIcon } from '../../icons';
import type { SummaryViewModel } from './SummaryViewModel';

const { withProvider, withContext } = createSlotRecipeContext({ key: 'summary' });
const Groups = withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'groups');
const Group = withContext<HTMLElement, HTMLChakraProps<'section'>>('section', 'group');
const GroupTitle = withContext<HTMLHeadingElement, HTMLChakraProps<'h3'>>('h3', 'groupTitle');

export const SummaryView = observer(({ viewModel: vm }: PropsWithViewModel<SummaryViewModel>) => (
    <PullToRefreshArea onRefresh={() => vm.refreshCommand.execute()}>
        <ListContent>
            {vm.dateTitle && (
                <Flex align="center" gap="2" px="4" pt="4">
                    <Heading as="h2" size="lg" tone="accent" flex="1">
                        {vm.dateTitle}
                    </Heading>
                    {/* For mouse and keyboard; on a phone, pulling the page down refreshes too. */}
                    <IconButton variant="ghost" size="sm" aria-label={t('Refresh')} {...bindCommand(vm.refreshCommand)}>
                        <RefreshIcon />
                    </IconButton>
                </Flex>
            )}
            {vm.shmaNotice && (
                <Box px="4" pt="3">
                    <Notice status="warning" onDismiss={() => void vm.dismissShmaNoticeCommand.execute()}>
                        {vm.shmaNotice}
                    </Notice>
                </Box>
            )}
            {vm.locationNotice && (
                <Box px="4" pt="3">
                    <Notice>{vm.locationNotice}</Notice>
                </Box>
            )}
            <Groups>
                {vm.groups.map((group) =>
                    group.items.length > 0 ? (
                        <Group key={group.title}>
                            <GroupTitle>{group.title}</GroupTitle>
                            <ItemsListView items={group.items} density="compact" />
                        </Group>
                    ) : null,
                )}
            </Groups>
        </ListContent>
    </PullToRefreshArea>
));
