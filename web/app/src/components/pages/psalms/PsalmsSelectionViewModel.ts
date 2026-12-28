import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { RoutesManager } from 'mvvm-lib-local';
import { BookNames, TelemetryService } from '@praypal/contracts';
import {
    getPsalmParagraphIndex,
    getPsalmsMonthDayChoices,
    getPsalmsReadingTexts,
    getPsalmsWeekDayChoices,
    isValidPsalmChapterText,
    parsePsalmChapter,
    psalmsMonthDayParameter,
    psalmsWeekDayParameter,
    PSALMS_ALL_PARAMETER,
    type PsalmsChoice,
} from '@praypal/content';
import { t } from '../../../i18n';
import { PrayersManager } from '../../../managers/prayers/PrayersManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { getTextSize } from '../../../managers/settings/text-size';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { AppRoutes, textRouteParams } from '../../app-routes';
import { PageViewModelBase } from '../../common/PageViewModelBase';

/** Choosing what to read in Psalms: by weekday, by day of the month, or from a chapter (`PsalmSelectionPageViewModel.cs`). */
@injectable()
export class PsalmsSelectionViewModel extends PageViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable.ref weekDayChoices: readonly PsalmsChoice[] = [];
    @observable.ref monthDayChoices: readonly PsalmsChoice[] = [];
    /** 0 = Sunday. */
    @observable selectedWeekDayIndex = 0;
    /** 0 = the 1st of the month. */
    @observable selectedMonthDayIndex = 0;
    /** A chapter number, in digits or Hebrew letters. */
    @observable chapter = '';
    @observable beforeReadingText = '';
    @observable afterReadingText = '';
    /** Only one of the before/after prayers is open at a time. */
    @observable expandedPrayer: 'before' | 'after' | undefined = undefined;

    readonly showByWeekDayCommand: RelayCommand;
    readonly showByMonthDayCommand: RelayCommand;
    readonly showByChapterCommand: RelayCommand;

    private loaded = false;

    constructor(
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(PrayersManager) private readonly prayersManager: PrayersManager,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        this.showByWeekDayCommand = new RelayCommand(() => this.showByWeekDay());
        this.showByMonthDayCommand = new RelayCommand(() => this.showByMonthDay());
        this.showByChapterCommand = new RelayCommand(() => this.showByChapter());
        makeObservable(this);
        handleActiveAwareWithCallback(this, () => void this.load());
    }

    get title(): string {
        return t('TehillimTitle');
    }

    /** The before and after prayers follow the size setting, as the reader does (issue #13). */
    get textSize(): number {
        return getTextSize(this.settingsManager);
    }

    @action.bound selectWeekDay(index: number): void {
        this.selectedWeekDayIndex = index;
    }

    @action.bound selectMonthDay(index: number): void {
        this.selectedMonthDayIndex = index;
    }

    /** Takes only a chapter from 1 to 150, in digits or letters; any other text leaves the last valid one (`PsalmEntry`). */
    @action.bound setChapter(value: string): void {
        if (isValidPsalmChapterText(value)) {
            this.chapter = value;
        }
    }

    @action.bound togglePrayer(prayer: 'before' | 'after'): void {
        this.expandedPrayer = this.expandedPrayer === prayer ? undefined : prayer;
    }

    private async load(): Promise<void> {
        if (this.loaded) {
            return;
        }
        this.loaded = true;

        try {
            const [ctx, dayInfo] = await Promise.all([this.prayersManager.getContentContext(), this.zmanimManager.getDayInfo()]);
            const jc = dayInfo.jewishCalendar;
            const texts = getPsalmsReadingTexts(ctx);

            runInAction(() => {
                this.weekDayChoices = getPsalmsWeekDayChoices(ctx);
                this.monthDayChoices = getPsalmsMonthDayChoices(ctx, jc.getDaysInJewishMonth());
                this.selectedWeekDayIndex = jc.getDayOfWeek() - 1;
                this.selectedMonthDayIndex = jc.getJewishDayOfMonth() - 1;
                this.beforeReadingText = texts.before;
                this.afterReadingText = texts.after;
            });
        } catch (error) {
            this.logger.error('Cannot fill psalm items.', error instanceof Error ? error : undefined);
        }
    }

    private showByWeekDay(): void {
        const day = this.selectedWeekDayIndex + 1;
        this.telemetry.trackEvent('Opened Psalm by week', { day: String(day) });
        this.routesManager.goTo(AppRoutes.text, textRouteParams(BookNames.Psalms, psalmsWeekDayParameter(day)));
    }

    private showByMonthDay(): void {
        const day = this.selectedMonthDayIndex + 1;
        this.telemetry.trackEvent('Opened Psalm by month', { day: String(day) });
        this.routesManager.goTo(AppRoutes.text, textRouteParams(BookNames.Psalms, psalmsMonthDayParameter(day)));
    }

    private showByChapter(): void {
        const chapter = parsePsalmChapter(this.chapter || '1');
        const index = getPsalmParagraphIndex(chapter);
        this.telemetry.trackEvent('Opened Psalm by verse', { verse: String(index + 1) });
        this.routesManager.goTo(AppRoutes.text, textRouteParams(BookNames.Psalms, PSALMS_ALL_PARAMETER, index));
    }
}
