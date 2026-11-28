import { Box, Text, FlexProps, TextProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import React, { ChangeEvent, ReactElement, useMemo, useRef } from 'react';
import { Field } from '../Field/Field';
import { FieldViewModel } from 'mvvm-lib';
import template from 'lodash/template';
import { selectTextOnFocus } from '../select-text-on-focus';
import { TextWithOverflow } from '../TextWithOverflow';

export interface FormFieldProps extends FlexProps {
    orientation?: 'horizontal' | 'vertical';
    children: ReactElement; // Only a single element is supported
    labelFormat?: string;
    /** For an input that carries the field's title itself, as a placeholder or an `aria-label`. */
    hideLabel?: boolean;
    hint?: string;
    labelTextProps?: TextProps;
    errorTextProps?: TextProps;
    field?: FieldViewModel<unknown>;
    matchExternalGrid?: boolean;
}

export const FormField = observer((props: FormFieldProps) => {
    const { children, orientation, labelTextProps, errorTextProps, hint, field: _field, labelFormat, hideLabel, matchExternalGrid, ...rest } = props;
    const field: FieldViewModel<unknown> | null = _field || findField(children);
    if (!field) {
        throw new Error('FormField could not extract "field" prop from children. Use the "field" prop to pass the FieldViewModel.');
    }
    const inputContainerRef = useRef<HTMLDivElement>(null);
    const labelTemplate = useMemo(() => template((labelFormat ?? '{0}').replace('{0}', '{str}'), {interpolate: /{([\S]+?)}/g}), [labelFormat]);
    const label = useMemo(() => labelTemplate({ str: field.title }), [field.title, labelFormat, labelTemplate]);

    return (
        <Field
            label={hideLabel ? '' : label}
            orientation={orientation}
            labelTextProps={labelTextProps}
            matchExternalGrid={matchExternalGrid}
            {...rest}
        >
            <Box onBlurCapture={() => field.setTouched(true)} ref={inputContainerRef}>
                {children}
                {hint && <Text fontSize='md' fontWeight='regular' color='gray.600'>{hint}</Text>}
                <Box visibility={field.isTouched && field.error ? 'visible' : 'hidden'}>
                    <TextWithOverflow
                        marginTop={1}
                        color='error'
                        fontWeight='regular'
                        fontSize='sm'
                        data-testid={`${field.name}InputError`}
                        maxWidth={inputContainerRef.current?.clientWidth || 200}
                        whiteSpace='pre-line'
                        occupyHeightWhenEmpty
                        {...errorTextProps}
                    >
                        {field.error}
                    </TextWithOverflow>
                </Box>
            </Box>
        </Field>
    );
});

const findField = (children: ReactElement<any>): FieldViewModel<unknown> | null => {
    const { props } = children;
    if (props?.field) {
        return props.field;
    }
    return null;
};

export function bindFieldToInput<T>(field: FieldViewModel<T>, converter?: (value: string) => T) {
    const convert = converter ?? ((v: string) => v as unknown as T);
    return {
        value: field.value,
        onChange: (e: ChangeEvent<HTMLInputElement>) => {
            field.setValue(convert(e.target.value));
        },
        ...selectTextOnFocus(),
        'data-testid': `${field.name}Input`,
        field,
    };
}

export function bindNumericFieldToInput(field: FieldViewModel<number>) {

    return {
        value: field.value,
        onChange: (e: ChangeEvent<HTMLInputElement>) => {
            if (e.target.value === '') {
                field.setValue(null as unknown as number);
            } else {
                field.setValue(Number(e.target.value));
            }
        },
        type: 'number',
        ...selectTextOnFocus(),
        'data-testid': `${field.name}Input`,
        field,
        isInvalid: field.isTouched && !field.isValid
    };
}

export function bindFieldToTagsInput<TField>(field: FieldViewModel<TField>) {
    return {
        value: field.value,
        onValuesChange: (value: TField) => field.setValue(value),
        ...selectTextOnFocus(),
        'data-testid': `${field.name}Input`,
        field
    };

}

export function bindFieldToMultiSelect<T>(field: FieldViewModel<T[]>, selectOptions: T[],) {
    return {
        ...selectTextOnFocus(),
        'data-testid': `${field.name}Input`,
        isMulti: true,
        closeMenuOnSelect: false,
        value: field.value,
        onChange: (value: unknown) => field.setValue([...(value as T[])]),
        options: selectOptions,
        field,
    };
}

/** An option of a select whose field holds `value`; bind it with `optionValue` as the converter. */
export interface SelectOption<T> {
    value: T;
    label: string;
}

export const optionValue = <T,>({ value }: SelectOption<T>): T => value;

export function bindFieldToSelect<TField, TOption>(field: FieldViewModel<TField>, selectOptions: TOption[], converter?: (value: TOption) => TField) {
    const convert = converter ?? defaultOptionConverter<TField>;

    return {
        value: selectOptions.find(option => convert(option) === field.value) ?? null,
        onChange: (value: unknown) => value != null && field.setValue(convert(value as TOption)),
        options: selectOptions,
        ...selectTextOnFocus(),
        placeholder: '',
        'data-testid': `${field.name}Input`,
        field
    };
}

function defaultOptionConverter<TField>(v: unknown): TField {
    if (hasIdLabelValueShape(v)) {
        return v.value as TField;
    }
    return v as TField;
}

function hasIdLabelValueShape(o: unknown): o is { id: unknown, label: unknown, value: unknown } {
    if (typeof o !== 'object' || o === null) {
        return false;
    }
    const keys = Object.keys(o);

    return keys.length === 3 &&
        keys.includes('id') &&
        keys.includes('label') &&
        keys.includes('value');
}

export const bindFieldToSwitch = (field: FieldViewModel<boolean>) => {
    return {
        isChecked: field.value,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => field.setValue(e.target.checked),
        // placeholder: `Type ${field.title}`,
        'data-testid': `${field.name}Input`,
        field
    };
};
