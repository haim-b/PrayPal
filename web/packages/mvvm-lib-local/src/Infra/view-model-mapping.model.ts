import { Newable } from 'inversify';
import { PropsWithViewModel } from 'mvvm-lib';

export interface ViewModelMapping {
    viewModel: Newable<unknown>,
    /** Each entry's View takes its own `viewModel` class, so a list of mappings can't name one view model type. */
    component: React.ComponentType<PropsWithViewModel<any>>,
}
