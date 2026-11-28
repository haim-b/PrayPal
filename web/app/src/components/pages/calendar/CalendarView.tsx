import { Box, Button, createSlotRecipeContext, Flex, Grid, Heading, IconButton, NativeSelect, Stack, type HTMLChakraProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { bindCommand } from 'mvvm-mobx';
import { t } from '../../../i18n';
import { NO_LOADING_PROP_BINDING } from '../../common/command-binding';
import { ItemsListView } from '../../common/ItemsListView';
import { Notice } from '../../common/Notice';
import { PageContent, PageLayout } from '../../common/PageLayout';
import { ChevronLeftIcon, ChevronRightIcon } from '../../icons';
import type { CalendarOption, CalendarViewModel } from './CalendarViewModel';

/** Sunday to Shabbat. */
const WEEKDAY_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

const calendar = createSlotRecipeContext({ key: 'calendar' });
const Weekday = calendar.withProvider<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'weekday');
const DayButton = calendar.withProvider<HTMLButtonElement, HTMLChakraProps<'button'> & { 'data-has-event'?: '' }>('button', 'day');
const DayNumber = calendar.withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'dayNumber');
const CivilDate = calendar.withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'civilDate');
const Details = calendar.withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'details');

export const CalendarView = observer(({ viewModel: vm }: PropsWithViewModel<CalendarViewModel>) => {
    const dayTimes = vm.dayTimes;

    return (
        <PageLayout
            viewModel={vm}
            actions={
                <Button
                    variant="appBarOutline"
                    size="sm"
                    me="2"
                    aria-label={t('TodayCommandTitle')}
                    {...bindCommand(vm.goToTodayCommand)}
                >
                    {vm.todayTitle || t('TodayCommandTitle')}
                </Button>
            }
        >
            <PageContent>
                <Stack gap="4">
                    <Flex gap="2" align="center">
                        {/* Right to left: the previous month is on the right. */}
                        <IconButton variant="ghost" aria-label={t('PreviousMonth')} {...bindCommand(vm.previousMonthCommand)}>
                            <ChevronRightIcon />
                        </IconButton>
                        <OptionSelect label={t('Month')} value={vm.month} options={vm.monthOptions} onChange={vm.selectMonth} />
                        <OptionSelect label={t('Year')} value={vm.year} options={vm.yearOptions} onChange={vm.selectYear} />
                        <IconButton variant="ghost" aria-label={t('NextMonth')} {...bindCommand(vm.nextMonthCommand)}>
                            <ChevronLeftIcon />
                        </IconButton>
                    </Flex>

                    <Grid templateColumns="repeat(7, 1fr)" gap="1" role="grid">
                        {WEEKDAY_LETTERS.map((letter) => (
                            <Weekday key={letter} role="columnheader">
                                {letter}
                            </Weekday>
                        ))}
                        {vm.days.map((day) => (
                            <DayButton
                                key={day.day}
                                type="button"
                                gridColumn={day.column + 1}
                                gridRow={day.row + 1}
                                aria-pressed={vm.isSelected(day)}
                                data-has-event={day.hasEvent ? '' : undefined}
                                {...bindCommand(vm.selectDayCommand, day, NO_LOADING_PROP_BINDING)}
                            >
                                <DayNumber>{day.dayTitle}</DayNumber>
                                <CivilDate>{day.civilTitle}</CivilDate>
                            </DayButton>
                        ))}
                    </Grid>

                    <Details>
                        {dayTimes.dateTitle && (
                            <Heading as="h2" size="md" tone="accent" px="4" pb="1">
                                {dayTimes.dateTitle}
                            </Heading>
                        )}
                        {dayTimes.locationNotice && (
                            <Box px="4" py="2">
                                <Notice>{dayTimes.locationNotice}</Notice>
                            </Box>
                        )}
                        <ItemsListView items={dayTimes.items} />
                    </Details>
                </Stack>
            </PageContent>
        </PageLayout>
    );
});

interface OptionSelectProps {
    label: string;
    value: number;
    options: readonly CalendarOption[];
    onChange: (value: number) => void;
}

const OptionSelect = ({ label, value, options, onChange }: OptionSelectProps) => (
    <NativeSelect.Root flex="1">
        <NativeSelect.Field aria-label={label} value={String(value)} onChange={(e) => onChange(Number(e.currentTarget.value))}>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.title}
                </option>
            ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
    </NativeSelect.Root>
);
