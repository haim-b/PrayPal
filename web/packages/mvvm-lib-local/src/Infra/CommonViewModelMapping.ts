import { ActionArray, EnumTemplateKey } from 'mvvm-lib';
import { ActionArrayPresenter } from '../action-array/ActionArrayPresenter';
import { EnumPresenter } from '../ViewModelPresenter/EnumPresenter';
import { ViewModelMapping } from './view-model-mapping.model';


export const COMMON_VIEW_MODEL_TO_VIEW_LIST: ViewModelMapping[] = [
    {
        viewModel: ActionArray,
        component: ActionArrayPresenter
    },
    {
        viewModel: EnumTemplateKey,
        component: EnumPresenter
    }
]