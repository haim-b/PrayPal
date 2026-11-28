import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { ViewModelPresenter } from 'mvvm-lib-local';
import { PageContent, PageLayout } from '../../common/PageLayout';
import type { PrayerDirectionViewModel } from './PrayerDirectionViewModel';

/** The compass runs while this page shows it (the presenter makes it active). */
export const PrayerDirectionView = observer(({ viewModel: vm }: PropsWithViewModel<PrayerDirectionViewModel>) => (
    <PageLayout viewModel={vm}>
        <PageContent>
            <ViewModelPresenter viewModel={vm.compass} />
        </PageContent>
    </PageLayout>
));
