import { Box, createSlotRecipeContext, Heading, type HTMLChakraProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ItemsListView } from '../../common/ItemsListView';
import { Notice } from '../../common/Notice';
import { ListContent, ScrollArea } from '../../common/PageLayout';
import type { SummaryViewModel } from './SummaryViewModel';

const { withProvider, withContext } = createSlotRecipeContext({ key: 'summary' });
const Groups = withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'groups');
const Group = withContext<HTMLElement, HTMLChakraProps<'section'>>('section', 'group');
const GroupTitle = withContext<HTMLHeadingElement, HTMLChakraProps<'h3'>>('h3', 'groupTitle');

export const SummaryView = observer(({ viewModel: vm }: PropsWithViewModel<SummaryViewModel>) => (
    <ScrollArea>
        <ListContent>
            {vm.dateTitle && (
                <Heading as="h2" size="lg" tone="accent" px="4" pt="4">
                    {vm.dateTitle}
                </Heading>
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
    </ScrollArea>
));
