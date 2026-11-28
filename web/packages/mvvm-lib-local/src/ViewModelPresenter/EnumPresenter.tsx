import { JSX, useMemo } from 'react';
import { Box, BoxProps } from '@chakra-ui/react';
import { createEnumTypeId, EnumPrototype, EnumType, EnumTemplateKey } from 'mvvm-lib';
import { PropsWithViewModel } from 'mvvm-lib';

const enumTypeIdToComponentMap = new Map<string, (enumValue: any) => JSX.Element>();

export const registerEnumPresenter = <T extends EnumType>(enumType: EnumPrototype<T>, presenterFactory: (enumValue: T) => JSX.Element) => {
    enumTypeIdToComponentMap.set(createEnumTypeId(enumType), presenterFactory);
}

export const EnumPresenter = (props: PropsWithViewModel<EnumTemplateKey<any>> & BoxProps) => { //StyleProps
    const { viewModel, ...rest } = props;

    const presenter = useMemo(() => findEnumPresenter(viewModel), [viewModel.enumTypeId, viewModel.value]);

    return (
        <Box {...rest}>
            {presenter}
        </Box>
    )
}

function findEnumPresenter(enumViewModel: EnumTemplateKey<any>) {
    const presenterFactory = enumTypeIdToComponentMap.get(enumViewModel.enumTypeId);

    if (!presenterFactory) {
        throw new Error(`No presenter found for enum type id: ${enumViewModel.enumTypeId}`);
    }

    return presenterFactory(enumViewModel.value);
}