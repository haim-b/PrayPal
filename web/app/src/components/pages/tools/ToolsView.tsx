import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ItemsListView } from '../../common/ItemsListView';
import { ListContent, ScrollArea } from '../../common/PageLayout';
import type { ToolsViewModel } from './ToolsViewModel';

export const ToolsView = observer(({ viewModel: vm }: PropsWithViewModel<ToolsViewModel>) => (
    <ScrollArea>
        <ListContent>
            <ItemsListView items={vm.items} />
        </ListContent>
    </ScrollArea>
));
