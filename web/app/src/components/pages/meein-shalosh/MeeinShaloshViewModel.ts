import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager } from 'mvvm-mobx';
import { RoutesManager } from 'mvvm-lib-local';
import {
    buildMeeinShalosh,
    getMeeinShaloshFormat,
    NO_MEEIN_SHALOSH_CHOICES,
    showsMezonotOfIsrael,
    type ContentContext,
    type MeeinShaloshChoices,
} from '@praypal/content';
import { t } from '../../../i18n';
import { PrayersManager } from '../../../managers/prayers/PrayersManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { getTextSize } from '../../../managers/settings/text-size';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { askDay } from '../../common/day-question';
import { PageViewModelBase } from '../../common/PageViewModelBase';

export type MeeinShaloshChoice = keyof MeeinShaloshChoices;

/** The choices are remembered under the Xamarin Preferences keys (the property names). */
const CHOICE_KEYS: Readonly<Record<MeeinShaloshChoice, string>> = {
    mezonot: 'Mezonot',
    mezonotIsrael: 'MezonotIsrael',
    geffen: 'Geffen',
    geffenIsrael: 'GeffenIsrael',
    fruit: 'Fruit',
    fruitIsrael: 'FruitIsrael',
};

/** Builds the Me'ein Shalosh blessing for what was eaten (`MeeinShaloshPageViewModel.cs`). */
@injectable()
export class MeeinShaloshViewModel extends PageViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable.ref choices: MeeinShaloshChoices = NO_MEEIN_SHALOSH_CHOICES;
    @observable.ref private ctx: ContentContext | undefined = undefined;
    @observable private format: string | undefined = undefined;

    private loaded = false;

    constructor(
        @inject(PrayersManager) private readonly prayersManager: PrayersManager,
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        makeObservable(this);
        handleActiveAwareWithCallback(this, () => void this.load());
    }

    get title(): string {
        return t('MeeinShaloshTitle');
    }

    /** The blessing follows the size setting, as the reader does (issue #13). */
    get textSize(): number {
        return getTextSize(this.settingsManager);
    }

    /** The blessing, or undefined until something is chosen. */
    @computed get text(): string | undefined {
        return this.ctx && this.format !== undefined ? buildMeeinShalosh(this.ctx, this.format, this.choices) : undefined;
    }

    @computed get isReady(): boolean {
        return this.format !== undefined;
    }

    @computed get showMezonotOfIsrael(): boolean {
        return showsMezonotOfIsrael(this.settingsManager.get('nusach'), this.choices);
    }

    @action.bound setChoice(choice: MeeinShaloshChoice, value: boolean): void {
        this.choices = { ...this.choices, [choice]: value };
        void this.settingsManager.setValue(CHOICE_KEYS[choice], String(value));
    }

    private async load(): Promise<void> {
        if (this.loaded) {
            return;
        }
        this.loaded = true;

        await this.runLongWork(async () => {
            const stored = await Promise.all(
                (Object.keys(CHOICE_KEYS) as MeeinShaloshChoice[]).map(
                    async (choice) => [choice, (await this.settingsManager.getValue(CHOICE_KEYS[choice])) === 'true'] as const,
                ),
            );
            const [ctx, dayInfo, mealDays] = await Promise.all([
                this.prayersManager.getContentContext(),
                this.zmanimManager.getDayInfo(),
                this.zmanimManager.getMealDays(),
            ]);
            let format = getMeeinShaloshFormat(ctx, dayInfo.jewishCalendar);

            // Between sunset and dawn the blessing follows the day the meal started; ask only when that changes it.
            if (mealDays) {
                const [earlier, later] = [mealDays.earlier, mealDays.later].map((day) => getMeeinShaloshFormat(ctx, day.jewishCalendar));
                format = later;
                if (earlier !== later) {
                    const day = await askDay(this.interactionManager, { kind: 'mealStart', days: [mealDays.earlier, mealDays.later] });
                    format = getMeeinShaloshFormat(ctx, day.jewishCalendar);
                }
            }

            runInAction(() => {
                this.choices = Object.fromEntries(stored) as unknown as MeeinShaloshChoices;
                this.ctx = ctx;
                this.format = format;
            });
        });
    }
}
