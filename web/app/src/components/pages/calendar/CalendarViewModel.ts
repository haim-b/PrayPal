import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { RoutesManager } from 'mvvm-lib-local';
import {
    CALENDAR_FIRST_YEAR,
    CALENDAR_LAST_YEAR,
    calendarDayToJewishCalendar,
    createJewishCalendar,
    formatHebrewDayNumber,
    formatHebrewYear,
    getCalendarMonth,
    isJewishLeapYear,
    shiftMonth,
    type CalendarDay,
} from '@praypal/content';
import { t } from '../../../i18n';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { PageViewModelBase } from '../../common/PageViewModelBase';
import { DayTimesViewModel } from './DayTimesViewModel';

export interface CalendarOption {
    readonly value: number;
    readonly title: string;
}

/** `JewishCalendar` month numbers. */
const NISSAN = 1;
const ELUL = 6;
const TISHREI = 7;
const SHEVAT = 11;
const ADAR = 12;
const ADAR_II = 13;

/** "תשרי|חשוון|...": Tishrei to Shevat, Adar, Adar I, Adar II, Nissan to Elul. */
function monthOptions(year: number): CalendarOption[] {
    const names = t('HebMonths').split('|');
    const options: CalendarOption[] = [];

    for (let month = TISHREI; month <= SHEVAT; month++) {
        options.push({ value: month, title: names[month - TISHREI] });
    }

    if (isJewishLeapYear(year)) {
        options.push({ value: ADAR, title: names[6] }, { value: ADAR_II, title: names[7] });
    } else {
        options.push({ value: ADAR, title: names[5] });
    }

    for (let month = NISSAN; month <= ELUL; month++) {
        options.push({ value: month, title: names[8 + month - NISSAN] });
    }

    return options;
}

const YEAR_OPTIONS: readonly CalendarOption[] = Array.from(
    { length: CALENDAR_LAST_YEAR - CALENDAR_FIRST_YEAR + 1 },
    (_, i) => ({ value: CALENDAR_FIRST_YEAR + i, title: formatHebrewYear(CALENDAR_FIRST_YEAR + i) }),
);

type DayKey = Pick<CalendarDay, 'year' | 'month' | 'day'>;

/** A Hebrew month calendar with the chosen day's times (`CalendarPageViewModel.cs`). */
@injectable()
export class CalendarViewModel extends PageViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable year: number;
    @observable month: number;
    @observable.ref selectedDay: DayKey | undefined = undefined;
    /** Today's day of the month in Hebrew letters, on the "today" button. */
    @observable todayTitle = '';

    readonly yearOptions = YEAR_OPTIONS;
    readonly dayTimes: DayTimesViewModel;
    readonly nextMonthCommand: RelayCommand;
    readonly previousMonthCommand: RelayCommand;
    readonly goToTodayCommand: RelayCommand;
    readonly selectDayCommand: RelayCommand<CalendarDay>;

    private loaded = false;

    constructor(
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);

        // Until today's Jewish date is known (it changes at sunset), start from the civil date.
        const start = createJewishCalendar(new Date(), this.inIsrael);
        this.year = start.getJewishYear();
        this.month = start.getJewishMonth();

        this.dayTimes = new DayTimesViewModel(zmanimManager, settingsManager, logger);
        this.nextMonthCommand = new RelayCommand(
            () => this.moveMonth(1),
            () => this.canMove(1),
        );
        this.previousMonthCommand = new RelayCommand(
            () => this.moveMonth(-1),
            () => this.canMove(-1),
        );
        this.goToTodayCommand = new RelayCommand(() => this.goToToday());
        this.selectDayCommand = new RelayCommand((day) => this.selectDay(day));

        makeObservable(this);
        handleActiveAwareWithCallback(this, () => {
            if (!this.loaded) {
                this.loaded = true;
                void this.goToToday();
            }
        });
    }

    get title(): string {
        return t('CalendarTitle');
    }

    @computed get monthOptions(): readonly CalendarOption[] {
        return monthOptions(this.year);
    }

    @computed get days(): readonly CalendarDay[] {
        return getCalendarMonth(this.year, this.month, this.inIsrael);
    }

    /** The number of week rows the month spans. */
    @computed get weekCount(): number {
        return this.days.reduce((rows, day) => Math.max(rows, day.row), 0);
    }

    isSelected(day: CalendarDay): boolean {
        const selected = this.selectedDay;
        return !!selected && selected.year === day.year && selected.month === day.month && selected.day === day.day;
    }

    @action.bound selectYear(year: number): void {
        this.year = year;
        // Adar II exists only in leap years.
        if (this.month === ADAR_II && !isJewishLeapYear(year)) {
            this.month = ADAR;
        }
    }

    @action.bound selectMonth(month: number): void {
        this.month = month;
    }

    private get inIsrael(): boolean {
        return this.settingsManager.get('isInIsrael');
    }

    @action private selectDay(day: CalendarDay): void {
        this.selectedDay = { year: day.year, month: day.month, day: day.day };
        void this.dayTimes.showDay(calendarDayToJewishCalendar(day, this.inIsrael));
    }

    @action private moveMonth(step: 1 | -1): void {
        const next = shiftMonth(this.year, this.month, step, this.inIsrael);
        this.year = next.year;
        this.month = next.month;
    }

    private canMove(step: 1 | -1): boolean {
        if (step === 1) {
            return !(this.year === CALENDAR_LAST_YEAR && this.month === ELUL);
        }
        return !(this.year === CALENDAR_FIRST_YEAR && this.month === TISHREI);
    }

    private async goToToday(): Promise<void> {
        try {
            const jc = (await this.zmanimManager.getDayInfo()).jewishCalendar;
            const today: DayKey = { year: jc.getJewishYear(), month: jc.getJewishMonth(), day: jc.getJewishDayOfMonth() };

            runInAction(() => {
                this.year = today.year;
                this.month = today.month;
                this.selectedDay = today;
                this.todayTitle = formatHebrewDayNumber(today.day);
            });

            await this.dayTimes.showDay(jc);
        } catch (error) {
            this.logger.error('Failed to select today.', error instanceof Error ? error : undefined);
        }
    }
}
