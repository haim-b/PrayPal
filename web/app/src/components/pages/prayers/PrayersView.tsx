import { Flex } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ItemsListView } from '../../common/ItemsListView';
import { ListContent, ScrollArea } from '../../common/PageLayout';
import type { PrayersViewModel } from './PrayersViewModel';

export const PrayersView = observer(({ viewModel: vm }: PropsWithViewModel<PrayersViewModel>) => (
    <Flex direction="column" h="full">
        <ScrollArea>
            <ListContent>
                <ItemsListView items={vm.items} />
            </ListContent>
        </ScrollArea>
    </Flex>
));
