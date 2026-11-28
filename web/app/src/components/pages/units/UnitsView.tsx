import {
    createSlotRecipeContext,
    Field,
    Flex,
    Input,
    NativeSelect,
    SegmentGroup,
    type HTMLChakraProps,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { t } from '../../../i18n';
import { PageContent, PageLayout } from '../../common/PageLayout';
import type { UnitsCategory, UnitsOpinion } from './units';
import type { UnitRow, UnitsViewModel } from './UnitsViewModel';

const { withProvider, withContext } = createSlotRecipeContext({ key: 'units' });

const Root = withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'root');
const Controls = withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'controls');
const Group = withContext<HTMLUListElement, HTMLChakraProps<'ul'>>('ul', 'group');
const GroupTitle = withContext<HTMLHeadingElement, HTMLChakraProps<'h2'>>('h2', 'groupTitle');
const Row = withContext<HTMLButtonElement, HTMLChakraProps<'button'>>('button', 'row');
const UnitName = withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'unit');
const Amount = withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'amount');

export const UnitsView = observer(({ viewModel: vm }: PropsWithViewModel<UnitsViewModel>) => (
    <PageLayout viewModel={vm}>
        <PageContent>
            <Root>
                <Controls>
                    <Choice<UnitsCategory>
                        label={t('UnitsTitle')}
                        value={vm.category}
                        options={[
                            { value: 'length', label: t('UnitsLength') },
                            { value: 'volume', label: t('UnitsVolume') },
                        ]}
                        onChange={vm.setCategory}
                    />

                    <Flex gap="2" align="flex-start">
                        <Field.Root invalid={!vm.isAmountValid} flex="1">
                            <Field.Label>{t('UnitsAmount')}</Field.Label>
                            <Input
                                value={vm.amountText}
                                inputMode="decimal"
                                autoComplete="off"
                                dir="ltr"
                                onChange={(e) => vm.setAmountText(e.currentTarget.value)}
                                onFocus={(e) => e.currentTarget.select()}
                            />
                        </Field.Root>
                        <Field.Root flex="1.4">
                            <Field.Label>{t('UnitsUnit')}</Field.Label>
                            <NativeSelect.Root>
                                <NativeSelect.Field
                                    value={vm.unit.key}
                                    onChange={(e) => vm.setUnit(e.currentTarget.value)}
                                >
                                    {vm.units.map((unit) => (
                                        <option key={unit.key} value={unit.key}>
                                            {unit.title}
                                        </option>
                                    ))}
                                </NativeSelect.Field>
                                <NativeSelect.Indicator />
                            </NativeSelect.Root>
                        </Field.Root>
                    </Flex>

                    <Field.Root>
                        <Field.Label>{t('UnitsOpinion')}</Field.Label>
                        <Choice<UnitsOpinion>
                            label={t('UnitsOpinion')}
                            value={vm.opinion}
                            options={[
                                { value: 'naeh', label: t('UnitsOpinionNaeh') },
                                { value: 'chazonIsh', label: t('UnitsOpinionChazonIsh') },
                            ]}
                            onChange={vm.setOpinion}
                        />
                        <Field.HelperText>{vm.opinionDetails}</Field.HelperText>
                    </Field.Root>
                </Controls>

                <Rows title={t('UnitsTraditional')} rows={vm.traditionalRows} vm={vm} />
                <Rows title={t('UnitsModern')} rows={vm.modernRows} vm={vm} />
                <Field.Root>
                    <Field.HelperText>{t('UnitsTapToConvert')}</Field.HelperText>
                </Field.Root>
            </Root>
        </PageContent>
    </PageLayout>
));

interface ChoiceProps<T extends string> {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (value: T) => void;
}

/** A segmented button (Material's), for a choice of two. */
const Choice = observer(<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) => (
    <SegmentGroup.Root
        aria-label={label}
        value={value}
        onValueChange={(e) => e.value && onChange(e.value as T)}
        w="full"
        size="lg"
    >
        <SegmentGroup.Indicator bg="accent.subtle" />
        {options.map((option) => (
            <SegmentGroup.Item
                key={option.value}
                value={option.value}
                flex="1"
                justifyContent="center"
                _checked={{ color: 'accent.fg', fontWeight: 'semibold' }}
            >
                <SegmentGroup.ItemText>{option.label}</SegmentGroup.ItemText>
                <SegmentGroup.ItemHiddenInput />
            </SegmentGroup.Item>
        ))}
    </SegmentGroup.Root>
)) as <T extends string>(props: ChoiceProps<T>) => React.JSX.Element;

const Rows = observer(({ title, rows, vm }: { title: string; rows: readonly UnitRow[]; vm: UnitsViewModel }) => (
    <section>
        <GroupTitle>{title}</GroupTitle>
        <Group>
            {rows.map(({ unit, amount, isSelected }) => (
                <li key={unit.key}>
                    <Row
                        type="button"
                        data-ripple
                        aria-selected={isSelected}
                        aria-pressed={isSelected}
                        onClick={() => vm.convertFrom(unit.key)}
                    >
                        <UnitName>{unit.title}</UnitName>
                        <Amount>{amount}</Amount>
                    </Row>
                </li>
            ))}
        </Group>
    </section>
));
