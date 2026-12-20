import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ItemsListView } from '../../common/ItemsListView';
import { ListContent, PageLayout } from '../../common/PageLayout';
import type { BibleViewModel } from './BibleViewModel';

export const BibleView = observer(({ viewModel: vm }: PropsWithViewModel<BibleViewModel>) => (
    <PageLayout viewModel={vm}>
        <ListContent>
            <ItemsListView items={vm.items} />
        </ListContent>
    </PageLayout>
));
