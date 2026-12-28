import { Button, Field, Flex, Input, NativeSelect, Stack } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { bindCommand, type Command } from 'mvvm-mobx';
import { t } from '../../../i18n';
import { toCssTextSize } from '../../../managers/settings/text-size';
import { PrayerText } from '../../common/AppText';
import { CollapsiblePanel } from '../../common/CollapsiblePanel';
import { PageContent, PageLayout } from '../../common/PageLayout';
import type { PsalmsSelectionViewModel } from './PsalmsSelectionViewModel';

export const PsalmsSelectionView = observer(({ viewModel: vm }: PropsWithViewModel<PsalmsSelectionViewModel>) => (
    <PageLayout viewModel={vm}>
        <PageContent>
            <Stack gap="6">
                <ChoiceRow
                    value={vm.selectedWeekDayIndex}
                    options={vm.weekDayChoices.map((choice) => choice.title)}
                    onChange={vm.selectWeekDay}
                    command={vm.showByWeekDayCommand}
                />
                <ChoiceRow
                    value={vm.selectedMonthDayIndex}
                    options={vm.monthDayChoices.map((choice) => choice.title)}
                    onChange={vm.selectMonthDay}
                    command={vm.showByMonthDayCommand}
                />

                <Field.Root>
                    <Flex gap="2" w="full" align="center">
                        <Field.Label flexShrink={0} m="0">
                            {t('GoToPsalmVerseTitle')}
                        </Field.Label>
                        {/* The view model turns down anything but a chapter from 1 to 150 (א to קנ). */}
                        <Input
                            flex="1"
                            value={vm.chapter}
                            placeholder="א"
                            autoComplete="off"
                            onChange={(e) => vm.setChapter(e.currentTarget.value)}
                        />
                        <Button variant="primary" {...bindCommand(vm.showByChapterCommand)}>
                            {t('GoToButtonTitle')}
                        </Button>
                    </Flex>
                    <Field.HelperText>{t('GoToPsalmVerseInstruction')}</Field.HelperText>
                </Field.Root>

                <Stack gap="2">
                    <CollapsiblePanel
                        title={t('BeforePsalmTitle')}
                        open={vm.expandedPrayer === 'before'}
                        onOpenChange={() => vm.togglePrayer('before')}
                    >
                        <PrayerText style={{ fontSize: toCssTextSize(vm.textSize) }}>{vm.beforeReadingText}</PrayerText>
                    </CollapsiblePanel>
                    <CollapsiblePanel
                        title={t('AfterPsalmTitle')}
                        open={vm.expandedPrayer === 'after'}
                        onOpenChange={() => vm.togglePrayer('after')}
                    >
                        <PrayerText style={{ fontSize: toCssTextSize(vm.textSize) }}>{vm.afterReadingText}</PrayerText>
                    </CollapsiblePanel>
                </Stack>
            </Stack>
        </PageContent>
    </PageLayout>
));

interface ChoiceRowProps {
    value: number;
    options: readonly string[];
    onChange: (index: number) => void;
    command: Command<void>;
}

const ChoiceRow = ({ value, options, onChange, command }: ChoiceRowProps) => (
    <Flex gap="2" w="full">
        <NativeSelect.Root flex="1">
            <NativeSelect.Field value={String(value)} onChange={(e) => onChange(Number(e.currentTarget.value))}>
                {options.map((option, index) => (
                    <option key={index} value={index}>
                        {option}
                    </option>
                ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Button variant="primary" {...bindCommand(command)}>
            {t('GoToButtonTitle')}
        </Button>
    </Flex>
);
