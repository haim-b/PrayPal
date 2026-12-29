import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import {
    CameraService,
    DayCritical,
    LocationService,
    NotificationException,
    TextResourcesService,
} from '@praypal/contracts';
import {
    ContentContext,
    findDocument,
    type ContentTexts,
    type DayJewishInfo,
    type DocumentEntry,
    type PrayerEnvironment,
    type TorahTexts,
} from '@praypal/content';
import { SettingsManager } from '../settings/SettingsManager';
import { ZmanimManager } from '../zmanim/ZmanimManager';
import type { DayQuestion, GeneratedText, PrayersManager } from './PrayersManager';

type BaseTexts = Omit<ContentTexts, 'torah' | 'slichot' | 'kinnot' | 'eicha'>;
type TextResource = Readonly<Record<string, string>>;

@injectable()
export class PrayersManagerImpl implements PrayersManager {
    private baseTexts: Promise<BaseTexts> | undefined;
    private torahTexts: Promise<TorahTexts> | undefined;
    private slichotTexts: Promise<Readonly<Record<string, string>>> | undefined;
    private kinnotTexts: Promise<{ kinnot: TextResource; eicha: TextResource }> | undefined;

    constructor(
        @inject(TextResourcesService) private readonly textResources: TextResourcesService,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(LocationService) private readonly locationService: LocationService,
        @inject(CameraService) private readonly cameraService: CameraService,
        @inject(Logger) private readonly logger: Logger,
    ) {}

    hasText(textName: string): boolean {
        return findDocument(textName, this.settingsManager.get('nusach')) !== undefined;
    }

    async generate(textName: string, parameter?: string, day?: DayJewishInfo): Promise<GeneratedText> {
        const nusach = this.settingsManager.get('nusach');
        const entry = findDocument(textName, nusach);

        if (!entry) {
            throw new Error(`There is no text '${textName}' for nusach ${nusach}.`);
        }

        if (day) {
            return this.build(entry, textName, parameter, day);
        }

        const question = await this.getDayQuestion(entry.dayCritical);

        if (!question) {
            return this.build(entry, textName, parameter, await this.zmanimManager.getDayInfo(entry.dayCritical));
        }

        // Ask only when the answer changes the text, such as on the evening before Rosh Chodesh.
        const later = await this.build(entry, textName, parameter, question.days[1]);
        const earlier = await this.build(entry, textName, parameter, question.days[0]);

        return JSON.stringify(earlier.document) === JSON.stringify(later.document) ? later : { ...later, dayQuestion: question };
    }

    /** The two days the text may be for, when the time alone doesn't tell (`DayCritical.MealStart` and `Candles`). */
    private async getDayQuestion(dayCritical: DayCritical): Promise<DayQuestion | undefined> {
        switch (dayCritical) {
            case DayCritical.MealStart: {
                const days = await this.zmanimManager.getMealDays();
                return days && { kind: 'mealStart', days: [days.earlier, days.later] };
            }
            case DayCritical.Candles: {
                const nights = await this.zmanimManager.getChanukahNights();
                return nights.length === 2 ? { kind: 'chanukahNight', days: [nights[0], nights[1]] } : undefined;
            }
            default:
                return undefined;
        }
    }

    private async build(entry: DocumentEntry, textName: string, parameter: string | undefined, dayInfo: DayJewishInfo): Promise<GeneratedText> {
        // The Kinnot are long, so they load only on the day they're said.
        const ctx = await this.createContext(entry.needsTorah, dayInfo.isTishaBeav);
        const document = entry.create(ctx, parameter);
        const showVeanenu = ctx.env.showVeanenu;
        let warning: string | undefined;
        let failed = false;

        try {
            await document.create(dayInfo);
        } catch (error) {
            if (error instanceof NotificationException) {
                warning = error.message;
            } else {
                failed = true;
                this.logger.error(
                    `Failed to generate content. Text name: ${textName}, Param: ${parameter ?? ''}.`,
                    error instanceof Error ? error : new Error(String(error)),
                );
            }
        }

        // The Amida turns Veanenu off once the rainy season is over; in C# it changed the setting itself.
        if (showVeanenu && !ctx.env.showVeanenu) {
            await this.settingsManager.set('showVeanenu', false);
        }

        return { document: document.toTextDocument(), warning, failed, day: dayInfo };
    }

    async getContentContext(): Promise<ContentContext> {
        return this.createContext(false);
    }

    private async createContext(withTorah: boolean, withKinnot = false): Promise<ContentContext> {
        const [texts, torah, slichot, kinnot, { isDeviceLocation }, nightChatzot] = await Promise.all([
            this.loadBaseTexts(),
            withTorah ? this.loadTorahTexts() : Promise.resolve(undefined),
            // Only Shacharit says Slichot, and it has a Torah reading.
            withTorah ? this.loadSlichot() : Promise.resolve(undefined),
            withKinnot ? this.loadKinnot() : Promise.resolve(undefined),
            this.zmanimManager.getPosition(),
            this.zmanimManager.getNightChatzot(true),
        ]);
        const now = new Date();

        const env: PrayerEnvironment = {
            nusach: this.settingsManager.get('nusach'),
            gender: this.settingsManager.get('gender'),
            isInMourningHouse: this.settingsManager.get('isInMourningHouse'),
            purimDays: this.settingsManager.get('purimDays'),
            isInIsrael: this.settingsManager.get('isInIsrael'),
            showVeanenu: this.settingsManager.get('showVeanenu'),
            now,
            nightChatzot: nightChatzot ?? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59),
            isLocationActive: this.settingsManager.get('useLocation') && this.locationService.isSupported,
            hasLocation: isDeviceLocation,
            requestCamera: () => this.canShowCamera(),
            logger: this.logger,
        };

        return new ContentContext({ ...texts, torah, slichot, ...kinnot }, env);
    }

    /**
     * Whether Shacharit shows the tefillin mirror: whenever the device has a camera. Unlike the Xamarin app, this
     * doesn't ask for the camera while the text is generated; the mirror asks when it is shown, and says so when the
     * camera isn't allowed.
     */
    private canShowCamera(): Promise<boolean> {
        return Promise.resolve(this.cameraService.isSupported);
    }

    private loadBaseTexts(): Promise<BaseTexts> {
        this.baseTexts ??= this.retryable(
            Promise.all([
                this.textResources.load('PrayersSfard'),
                this.textResources.load('PrayersAshkenaz'),
                this.textResources.load('PrayersEdotMizrach'),
                this.textResources.load('PrayersBaladi'),
                this.textResources.load('Psalms'),
            ]).then(([PrayersSfard, PrayersAshkenaz, PrayersEdotMizrach, PrayersBaladi, Psalms]) => ({
                PrayersSfard,
                PrayersAshkenaz,
                PrayersEdotMizrach,
                PrayersBaladi,
                Psalms,
            })),
            () => (this.baseTexts = undefined),
        );
        return this.baseTexts;
    }

    private loadTorahTexts(): Promise<TorahTexts> {
        this.torahTexts ??= this.retryable(
            Promise.all([
                this.textResources.load('Genesis'),
                this.textResources.load('Exodus'),
                this.textResources.load('Leviticus'),
                this.textResources.load('Numbers'),
                this.textResources.load('Deuteronomy'),
            ]).then(([Genesis, Exodus, Leviticus, Numbers, Deuteronomy]) => ({
                Genesis,
                Exodus,
                Leviticus,
                Numbers,
                Deuteronomy,
            })),
            () => (this.torahTexts = undefined),
        );
        return this.torahTexts;
    }

    private loadSlichot(): Promise<Readonly<Record<string, string>>> {
        this.slichotTexts ??= this.retryable(this.textResources.load('Slichot'), () => (this.slichotTexts = undefined));
        return this.slichotTexts;
    }

    /** The Kinnot, and Eicha, read with them (issue #57). */
    private loadKinnot(): Promise<{ kinnot: TextResource; eicha: TextResource }> {
        this.kinnotTexts ??= this.retryable(
            Promise.all([this.textResources.load('Kinnot'), this.textResources.load('Lamentations')]).then(([kinnot, eicha]) => ({
                kinnot,
                eicha,
            })),
            () => (this.kinnotTexts = undefined),
        );
        return this.kinnotTexts;
    }

    /** Forgets a failed load, so the next call tries again. */
    private retryable<T>(promise: Promise<T>, forget: () => void): Promise<T> {
        promise.catch(forget);
        return promise;
    }
}
