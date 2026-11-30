import { Collapsible, createSlotRecipeContext, Flex, type HTMLChakraProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { t } from '../../../i18n';
import { ItemsListView } from '../../common/ItemsListView';
import { ListContent, ScrollArea } from '../../common/PageLayout';
import { InfoOutlineIcon, JumpListIcon } from '../../icons';
import type { PrayersViewModel } from './PrayersViewModel';

const headingPreview = createSlotRecipeContext({ key: 'headingPreview' });
const HeadingPreview = headingPreview.withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'root');
const HeadingPreviewTitle = headingPreview.withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'title');

export const PrayersView = observer(({ viewModel: vm }: PropsWithViewModel<PrayersViewModel>) => (
    <Flex direction="column" h="full">
        <ScrollArea>
            <ListContent>
                <ItemsListView items={vm.items} />
            </ListContent>
        </ScrollArea>
    </Flex>
));
