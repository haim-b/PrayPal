import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ItemsListView } from '../../common/ItemsListView';
import { ListContent, ScrollArea } from '../../common/PageLayout';
import type { BooksViewModel } from './BooksViewModel';

export const BooksView = observer(({ viewModel: vm }: PropsWithViewModel<BooksViewModel>) => (
    <ScrollArea>
        <ListContent>
            <ItemsListView items={vm.items} />
        </ListContent>
    </ScrollArea>
));
