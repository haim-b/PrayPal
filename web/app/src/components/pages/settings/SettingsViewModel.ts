import { inject, injectable } from 'inversify';
import EventBus from 'js-event-bus';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware, type Cleanup } from 'mvvm-lib';
import { InteractionManager, RelayCommand } from 'mvvm-mobx';
import { PaneViewModelBase, subscribe } from 'mvvm-lib-local';
import {
    ALOT_OFFSETS,
    CANDLE_LIGHTING_MINUTES,
    ExternalLinksService,
    Gender,
    NIGHTFALL_OFFSETS,
    Nusach,
    PermissionsService,
    PurimDays,
    SHABBAT_END_OFFSETS,
    TelemetryService,
    Theme,
    TimeCalcMethod,
    type PermissionKind,
    type ZmanOffset,
} from '@praypal/contracts';
import { t, tf } from '../../../i18n';
import type { AppSettings, SettingName } from '../../../managers/settings/app-settings';
import { SettingsChangedEventPayload } from '../../../managers/settings/settings-events';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { getTextSizeMode, type TextSizeMode } from '../../../managers/settings/text-size';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { ACCENT_NAMES, ACCENT_PALETTES, accentContrast, type AccentName } from '../../../theme/accent-palettes';

/** Reports become issues in the app's repository (it is public, so any GitHub user can open one). */
const REPORT_ISSUE_URL = 'https://github.com/haim-b/PrayPal/issues/new';

export interface SettingOption<T> {
    readonly value: T;
    readonly title: string;
}

/** The opinions on a time, by the sun's angle, or by minutes before sunrise or after sunset. */
function createOffsetOptions(offsets: readonly ZmanOffset[], from: 'sunrise' | 'sunset'): readonly SettingOption<ZmanOffset>[] {
    const getKey = (offset: ZmanOffset) => {
        if (offset.endsWith('deg')) {
            return 'ZmanDegrees';
        }
        if (from === 'sunrise') {
            return 'ZmanMinutesBeforeSunrise';
        }
        return offset === '72min' ? 'ZmanRabbenuTam' : 'ZmanMinutesAfterSunset';
    };
    return offsets.map((value) => ({ value, title: tf(getKey(value), parseFloat(value)) }));
}

/** A permission the app uses, and why (`PermissionInfo` in `SettingsViewModel.cs`). */
export class PermissionInfoViewModel {
    constructor(
        readonly kind: PermissionKind,
        readonly title: string,
        readonly reason: string,
        readonly isAllowed: boolean,
    ) {}
}

/** The settings tab (`SettingsViewModel.cs`). */
@injectable()
export class SettingsViewModel extends PaneViewModelBase implements ActiveAware {
    @observable isActive = false;
    @observable nusach: Nusach;
    @observable gender: Gender;
    @observable purimDays: PurimDays;
    @observable timeCalcMethod: TimeCalcMethod;
    @observable candleLightingMinutes: number;
    @observable shabbatEnd: ZmanOffset;
    @observable alot: ZmanOffset;
    @observable nightfall: ZmanOffset;
    @observable textSizeMode: TextSizeMode;
    @observable theme: Theme;
    @observable accent: string;
    @observable showVeanenu: boolean;
    @observable isInChul: boolean;
    /** The rain prayer setting is offered only in its season. */
    @observable showVeanenuSetting = false;
    @observable.ref permissions: readonly PermissionInfoViewModel[] = [];

    readonly nusachOptions: readonly SettingOption<Nusach>[] = [
        { value: Nusach.Ashkenaz, title: t('NusachAshkenazTitle') },
        { value: Nusach.Baladi, title: t('NusachBaladiTitle') },
        { value: Nusach.Sfard, title: t('NusachSfardTitle') },
        { value: Nusach.EdotMizrach, title: t('NusachEdotMizrachTitle') },
    ];
    readonly genderOptions: readonly SettingOption<Gender>[] = [
        { value: Gender.Both, title: t('GenderBoth') },
        { value: Gender.Male, title: t('GenderMale') },
        { value: Gender.Female, title: t('GenderFemale') },
    ];
    readonly purimDaysOptions: readonly SettingOption<PurimDays>[] = [
        { value: PurimDays.Fourteenth, title: t('PurimDaysFourteenth') },
        { value: PurimDays.Fifteenth, title: t('PurimDaysFifteenth') },
        { value: PurimDays.Both, title: t('PurimDaysBoth') },
    ];
    readonly timeCalcMethodOptions: readonly SettingOption<TimeCalcMethod>[] = [
        { value: TimeCalcMethod.Gra, title: t('Gra') },
        { value: TimeCalcMethod.Mga, title: t('Mga') },
    ];
    readonly candleLightingOptions: readonly SettingOption<number>[] = CANDLE_LIGHTING_MINUTES.map((value) => ({
        value,
        title: tf('ZmanMinutesBeforeSunset', value),
    }));
    readonly shabbatEndOptions = createOffsetOptions(SHABBAT_END_OFFSETS, 'sunset');
    readonly alotOptions = createOffsetOptions(ALOT_OFFSETS, 'sunrise');
    readonly nightfallOptions = createOffsetOptions(NIGHTFALL_OFFSETS, 'sunset');
    readonly fontSizeOptions: readonly SettingOption<TextSizeMode>[] = [
        { value: 'regular', title: t('FontSizeSettingLabelRegular') },
        { value: 'large', title: t('FontSizeSettingLabelLarge') },
        { value: 'pinch', title: t('FontSizeSettingLabelPinch') },
    ];
    readonly themeOptions: readonly SettingOption<Theme>[] = [
        { value: Theme.FromOS, title: t('ThemeNameFromOS') },
        { value: Theme.Light, title: t('ThemeNameLight') },
        { value: Theme.Dark, title: t('ThemeNameDark') },
    ];
    /** The accent colors (issue #10), each with its color for the swatch. */
    readonly accentOptions: readonly (SettingOption<AccentName> & { readonly color: string; readonly contrast: string })[] =
        ACCENT_NAMES.map((name) => ({
            value: name,
            title: t('Accent' + name[0].toUpperCase() + name.slice(1)),
            color: ACCENT_PALETTES[name][5],
            contrast: accentContrast(name),
        }));

    readonly requestPermissionsCommand: RelayCommand;
    /** Opens a new GitHub issue in the app's repository, with the details the report needs filled in. */
    readonly reportIssueCommand: RelayCommand;

    constructor(
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(PermissionsService) private readonly permissionsService: PermissionsService,
        @inject(ExternalLinksService) private readonly externalLinks: ExternalLinksService,
        @inject(TelemetryService) private readonly telemetry: TelemetryService,
        @inject(EventBus) private readonly eventBus: EventBus,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger);
        this.nusach = settingsManager.get('nusach');
        this.gender = settingsManager.get('gender');
        this.purimDays = settingsManager.get('purimDays');
        this.timeCalcMethod = settingsManager.get('timeCalcMethod');
        this.candleLightingMinutes = settingsManager.get('candleLightingMinutes');
        this.shabbatEnd = settingsManager.get('shabbatEnd');
        this.alot = settingsManager.get('alot');
        this.nightfall = settingsManager.get('nightfall');
        this.textSizeMode = getTextSizeMode(settingsManager);
        this.theme = settingsManager.get('theme');
        this.accent = settingsManager.get('accent');
        this.showVeanenu = settingsManager.get('showVeanenu');
        this.isInChul = !settingsManager.get('isInIsrael');

        this.requestPermissionsCommand = new RelayCommand(() => this.requestPermissions());
        this.reportIssueCommand = new RelayCommand(() => this.externalLinks.openUrl(this.reportIssueUrl));

        makeObservable(this);

        let unsubscribe: Cleanup | undefined;
        handleActiveAwareWithCallback(
            this,
            () => {
                // Settings can change elsewhere: location turns off when its permission is gone, Veanenu after the season.
                unsubscribe = subscribe(this.eventBus, SettingsChangedEventPayload, () => this.readSettings());
                void this.refresh(false);
            },
            () => unsubscribe?.(),
        );
    }

    get title(): string {
        return t('Settings');
    }

    get reportIssueUrl(): string {
        const nusach = this.nusachOptions.find((o) => o.value === this.nusach)?.title ?? '';
        const device = typeof navigator === 'undefined' ? '' : navigator.userAgent;
        const query = new URLSearchParams({ body: tf('ReportIssueBody', nusach, device) });
        return `${REPORT_ISSUE_URL}?${query.toString()}`;
    }

    @computed get arePermissionsRequired(): boolean {
        return this.permissions.some((p) => !p.isAllowed);
    }

    @action.bound setNusach(value: Nusach): void {
        this.nusach = value;
        this.save('nusach', value);
    }

    @action.bound setGender(value: Gender): void {
        this.gender = value;
        this.save('gender', value);
    }

    @action.bound setPurimDays(value: PurimDays): void {
        this.purimDays = value;
        this.save('purimDays', value);
    }

    @action.bound setTimeCalcMethod(value: TimeCalcMethod): void {
        this.timeCalcMethod = value;
        this.save('timeCalcMethod', value);
    }

    @action.bound setCandleLightingMinutes(value: number): void {
        this.candleLightingMinutes = value;
        this.save('candleLightingMinutes', value);
    }

    @action.bound setShabbatEnd(value: ZmanOffset): void {
        this.shabbatEnd = value;
        this.save('shabbatEnd', value);
    }

    @action.bound setAlot(value: ZmanOffset): void {
        this.alot = value;
        this.save('alot', value);
    }

    @action.bound setNightfall(value: ZmanOffset): void {
        this.nightfall = value;
        this.save('nightfall', value);
    }

    @action.bound setTextSizeMode(value: TextSizeMode): void {
        this.textSizeMode = value;
        this.save('usePinchTextSize', value === 'pinch');
        // Pinching starts from the size there was, so it stays saved.
        if (value !== 'pinch') {
            this.save('useLargeFont', value === 'large');
        }
    }

    @action.bound setTheme(value: Theme): void {
        this.theme = value;
        this.save('theme', value);
    }

    @action.bound setAccent(value: AccentName): void {
        this.accent = value;
        this.save('accent', value);
    }

    @action.bound setShowVeanenu(value: boolean): void {
        this.showVeanenu = value;
        this.save('showVeanenu', value);
    }

    @action.bound setIsInChul(value: boolean): void {
        this.isInChul = value;
        this.save('isInIsrael', !value);
    }

    @action private readSettings(): void {
        this.showVeanenu = this.settingsManager.get('showVeanenu');
        this.isInChul = !this.settingsManager.get('isInIsrael');
    }

    private save<K extends SettingName>(name: K, value: AppSettings[K]): void {
        void this.settingsManager.set(name, value);
    }

    private async requestPermissions(): Promise<void> {
        try {
            await this.permissionsService.request('location');
            await this.permissionsService.request('camera');
        } catch (error) {
            this.logger.error('Failed to request permissions.', error instanceof Error ? error : undefined);
        }

        await this.refresh(true);
    }

    private async refresh(afterRequest: boolean): Promise<void> {
        try {
            const dayInfo = await this.zmanimManager.getDayInfo();
            const [location, camera] = await Promise.all([
                this.permissionsService.check('location'),
                this.permissionsService.check('camera'),
            ]);

            const permissions = [
                new PermissionInfoViewModel('location', t('LocationPermissionTitle'), t('UseLocationPrivacyPolicy'), location === 'granted'),
                new PermissionInfoViewModel('camera', t('CameraPermissionTitle'), t('CameraPermissionReason'), camera === 'granted'),
            ];

            runInAction(() => {
                this.showVeanenuSetting = dayInfo.isVetenBracha(new Date());
                this.permissions = permissions;
            });

            // As in C#: location is used exactly when it's allowed.
            await this.settingsManager.set('useLocation', permissions[0].isAllowed);

            if (afterRequest) {
                this.telemetry.trackEvent(
                    'Permissions changed',
                    Object.fromEntries(permissions.map((p) => [p.kind, String(p.isAllowed)])),
                );
            }
        } catch (error) {
            this.logger.error('Failed to initialize settings view model.', error instanceof Error ? error : undefined);
        }
    }
}
