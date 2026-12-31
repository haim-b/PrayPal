import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { InteractionManager } from 'mvvm-mobx';
import {
    factory,
    Notification,
    NotificationsInteractionManager,
    Notify,
    RoutesManager,
    type RouteParams,
    type RouteParamsAware,
} from 'mvvm-lib-local';
import {
    BookNames,
    isTextContent,
    PrayerNames,
    PrayingMode,
    ScreenWakeService,
    type Paragraph,
    type SpecialContentKind,
    type TextDocument,
} from '@praypal/contracts';
import { applyPrayingMode, hasPrayingModes } from '@praypal/content';
import { t } from '../../../i18n';
import { PrayersManager } from '../../../managers/prayers/PrayersManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { getTextSize, getTextSizeMode } from '../../../managers/settings/text-size';
import { ZmanimManager } from '../../../managers/zmanim/ZmanimManager';
import { askDay } from '../../common/day-question';
import { PageViewModelBase } from '../../common/PageViewModelBase';
import { SHMA_REMINDER_REFRESH_MS, ShmaReminder } from '../../common/ShmaReminder';
import { CompassViewModel } from '../prayer-direction/CompassViewModel';
import { clampAutoScrollSpeed, MAX_AUTO_SCROLL_SPEED } from './auto-scroll';
import { TefillinMirrorViewModel } from './TefillinMirrorViewModel';

/** A paragraph as the reader shows it. `index` counts the paragraphs of the whole text, from 0. */
export interface ReaderItem {
    readonly index: number;
    readonly paragraph: Paragraph;
    /** A special paragraph's view model, shown with the View registered for its class. */
    readonly viewModel?: object;
}

export interface ReaderSection {
    readonly title?: string;
    /** The title is on a panel in the section, so there is no heading. */
    readonly isTitleInPanel?: boolean;
    readonly items: readonly ReaderItem[];
}

/** An entry of the jump list: a titled section, or a titled paragraph in texts without sections. */
export interface JumpTarget {
    readonly title: string;
    readonly shortTitle?: string;
    /** The section's (or paragraph's) element id. */
    readonly anchorId: string;
}

/** The page title when the text has none, by text name. */
const TEXT_TITLE_KEYS: Readonly<Record<string, string>> = {
    Shacharit: 'ShacharitTitle',
    Mincha: 'MinchaTitle',
    Arvit: 'ArvitTitle',
    BirkatHamazon: 'BirkatHamazonTitle',
    BedtimeShma: 'BedtimeShmaTitle',
    HannukahCandles: 'HadlakatNerotHannukahTitle',
    TfilatHaDerech: 'TfilatHaderechTitle',
    IggerretHaramban: 'IgerretHarambanTitle',
    Psalms: 'TehillimTitle',
};

export const sectionAnchorId = (index: number) => `section-${index}`;
export const paragraphAnchorId = (index: number) => `paragraph-${index}`;

/**
 * Shows a prayer or book text (`TextPresenterViewModel.cs`). The route gives the text name, its parameter
 * (which Psalms), and the paragraph to open at.
 */
@injectable()
export class TextReaderViewModel extends PageViewModelBase implements RouteParamsAware, ActiveAware {
    @observable isActive = false;
    // Every observable field needs an initial value, even undefined: `makeObservable` skips fields that don't exist yet.
    /** The text as it is shown, in the praying mode. */
    @observable.ref document: TextDocument | undefined = undefined;
    @observable.ref sections: readonly ReaderSection[] = [];
    /** The sections (each an Amida) shown as the chazan's repetition rather than the silent prayer (issue #61). */
    @observable.ref repetitionSections: ReadonlySet<number> = new Set();
    /** How the user prays, in the prayers that have modes (issue #70). Both are kept for the next prayers. */
    @observable prayingMode: PrayingMode;
    @observable isInMourningHouse: boolean;
    /** Whether every Kadish Yatom is open, in all the modes; kept for the next prayers. */
    @observable isKadishYatomOpen: boolean;
    @observable isLoading = false;
    /** The text scrolls by itself (issue #62), at a speed kept for the next texts. */
    @observable isAutoScrolling = false;
    @observable autoScrollSpeed: number;
    /** Shown above the text when it failed part way, or the text itself has a notice. */
    @observable message: { level: 'warning' | 'error'; text: string } | undefined = undefined;

    /** The compass of the prayer direction dialog (issue #60); it runs only while the dialog shows it. */
    readonly compass: CompassViewModel;

    textName = '';
    textParam: string | undefined;
    /** The paragraph to scroll to when the text is shown (`StartFromParagraphIndex`). */
    startAtParagraph: number | undefined;
    /** The text's size (see `text-size.ts`), which pinching changes if the user chose so (issue #66). */
    @observable textSize: number;
    readonly canPinchTextSize: boolean;
    /** In Shacharit, the warning that the time for Shma is about to end (issue #63). */
    readonly shmaReminder = new ShmaReminder();

    private generated = false;
    /** The generated text, before the praying mode is applied. */
    private fullDocument: TextDocument | undefined;
    /** Counts the builds, so an older one that ends late is dropped. */
    private buildId = 0;
    private shmaTimer: ReturnType<typeof setInterval> | undefined;

    constructor(
        @inject(PrayersManager) private readonly prayersManager: PrayersManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(factory(TefillinMirrorViewModel)) private readonly mirrorFactory: () => TefillinMirrorViewModel,
        @inject(factory(CompassViewModel)) compassFactory: () => CompassViewModel,
        @inject(NotificationsInteractionManager) private readonly notifications: InteractionManager,
        @inject(ScreenWakeService) private readonly screenWake: ScreenWakeService,
        @inject(ZmanimManager) private readonly zmanimManager: ZmanimManager,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        this.compass = compassFactory();
        this.prayingMode = settingsManager.get('prayingMode');
        this.isInMourningHouse = settingsManager.get('isInMourningHouse');
        this.isKadishYatomOpen = settingsManager.get('isKadishYatomOpen');
        this.textSize = getTextSize(settingsManager);
        this.canPinchTextSize = getTextSizeMode(settingsManager) === 'pinch';
        this.autoScrollSpeed = clampAutoScrollSpeed(settingsManager.get('autoScrollSpeed'));
        makeObservable(this);
        // Within a prayer the screen stays on; elsewhere the device's own timeout applies (issue #50).
        handleActiveAwareWithCallback(
            this,
            () => {
                void this.screenWake.keepOn();
                void this.generate();
                this.startShmaReminder();
            },
            () => {
                void this.screenWake.allowSleep();
                this.stopShmaReminder();
                this.setAutoScrolling(false);
            },
        );
    }

    /** Checks the time for Shma every minute while the reader is shown (only Shacharit asks). */
    private startShmaReminder(): void {
        if (this.shmaTimer) {
            return;
        }
        void this.checkShmaTime();
        this.shmaTimer = setInterval(() => void this.checkShmaTime(), SHMA_REMINDER_REFRESH_MS);
    }

    private stopShmaReminder(): void {
        clearInterval(this.shmaTimer);
        this.shmaTimer = undefined;
    }

    private async checkShmaTime(): Promise<void> {
        // Read here, not on activation: the reader can be activated before it is told which text it shows.
        if (this.textName !== PrayerNames.Shacharit) {
            this.shmaReminder.update(undefined, new Date());
            return;
        }
        try {
            const now = new Date();
            this.shmaReminder.update((await this.zmanimManager.getShacharitInfo(now))?.endOfShma, now);
        } catch (error) {
            this.logger.error('Failed to check the time for Shma.', error instanceof Error ? error : undefined);
        }
    }

    @computed get title(): string {
        return this.document?.title || t(TEXT_TITLE_KEYS[this.textName] ?? 'ApplicationTitle');
    }

    /** A prayer said facing Jerusalem: the title bar offers the prayer direction. */
    @computed get hasPrayerDirection(): boolean {
        return !!this.document?.hasPrayerDirection;
    }

    @computed get jumpTargets(): readonly JumpTarget[] {
        if (!this.document) {
            return [];
        }

        if (this.document.hasGroups) {
            return this.document.sections.flatMap((section, index) =>
                section.title ? [{ title: section.title, shortTitle: section.shortTitle, anchorId: sectionAnchorId(index) }] : [],
            );
        }

        return this.sections.flatMap((section) =>
            section.items.flatMap((item) =>
                isTextContent(item.paragraph.content) && item.paragraph.title
                    ? [{ title: item.paragraph.title, anchorId: paragraphAnchorId(item.index) }]
                    : [],
            ),
        );
    }

    /** Psalms and the Torah's books list their chapters as a grid of short titles (`UseCompactZoomedOutItems`). */
    get useCompactJumpList(): boolean {
        return this.textName === BookNames.Psalms || this.textName === BookNames.Torah;
    }

    get initialAnchorId(): string | undefined {
        return this.startAtParagraph && this.startAtParagraph > 0 ? paragraphAnchorId(this.startAtParagraph) : undefined;
    }

    setRouteParams(params: RouteParams): void {
        this.textName = params.textName ?? '';
        this.textParam = params.textParam;
        const startAt = Number(params.startAt);
        this.startAtParagraph = Number.isInteger(startAt) ? startAt : undefined;
    }

    get hasPrayingModes(): boolean {
        return hasPrayingModes(this.textName);
    }

    @action.bound setPrayingMode(value: PrayingMode): void {
        this.prayingMode = value;
        void this.settingsManager.set('prayingMode', value);
        this.showDocument();
    }

    /** Builds the text again, since what is said there is different. */
    @action.bound setIsInMourningHouse(value: boolean): void {
        this.isInMourningHouse = value;
        void this.settingsManager.set('isInMourningHouse', value);
        void this.rebuild();
    }

    @action.bound setKadishYatomOpen(value: boolean): void {
        this.isKadishYatomOpen = value;
        void this.settingsManager.set('isKadishYatomOpen', value);
    }

    private async rebuild(): Promise<void> {
        const buildId = ++this.buildId;
        try {
            const { document } = await this.prayersManager.generate(this.textName, this.textParam);
            if (buildId === this.buildId) {
                runInAction(() => {
                    this.fullDocument = document;
                    this.showDocument();
                });
            }
        } catch (error) {
            this.logger.error('Failed to build the text again.', error instanceof Error ? error : undefined);
        }
    }

    /** Shows the generated text in the praying mode. */
    @action private showDocument(): void {
        if (!this.fullDocument) {
            return;
        }
        const document = this.hasPrayingModes ? applyPrayingMode(this.fullDocument, this.prayingMode) : this.fullDocument;
        this.document = document;
        this.sections = this.toReaderSections(document);
        this.repetitionSections = new Set();
    }

    @action setRepetition(sectionIndex: number, isOn: boolean): void {
        const sections = new Set(this.repetitionSections);
        if (isOn) {
            sections.add(sectionIndex);
        } else {
            sections.delete(sectionIndex);
        }
        this.repetitionSections = sections;
    }

    @action.bound setAutoScrolling(isOn: boolean): void {
        this.isAutoScrolling = isOn;
    }

    @computed get canScrollFaster(): boolean {
        return this.autoScrollSpeed < MAX_AUTO_SCROLL_SPEED;
    }

    @computed get canScrollSlower(): boolean {
        return this.autoScrollSpeed > 1;
    }

    @action changeAutoScrollSpeed(by: number): void {
        this.autoScrollSpeed = clampAutoScrollSpeed(this.autoScrollSpeed + by);
        void this.settingsManager.set('autoScrollSpeed', this.autoScrollSpeed);
    }

    @action.bound setTextSize(size: number): void {
        this.textSize = size;
    }

    /** Keeps the size for every text, once the pinch is over. */
    readonly saveTextSize = (): void => {
        void this.settingsManager.set('pinchedTextSize', this.textSize);
    };

    private async generate(): Promise<void> {
        // Activation repeats when the view remounts; the text is built once.
        if (this.generated) {
            return;
        }
        this.generated = true;
        const buildId = ++this.buildId;

        await this.runLongWork(async () => {
            runInAction(() => (this.isLoading = true));
            try {
                let result = await this.prayersManager.generate(this.textName, this.textParam);

                // Around the change of day the text may be for either of two days; the user tells which.
                if (result.dayQuestion) {
                    const day = await askDay(this.interactionManager, result.dayQuestion);
                    if (day !== result.day) {
                        result = await this.prayersManager.generate(this.textName, this.textParam, day);
                    }
                }

                runInAction(() => {
                    // Unless the user has already asked for another text (see `setIsInMourningHouse`).
                    if (buildId === this.buildId) {
                        this.fullDocument = result.document;
                        this.showDocument();
                    }
                    if (result.warning) {
                        this.message = { level: 'warning', text: result.warning };
                    } else if (result.failed) {
                        this.message = { level: 'error', text: t('TextGenerationErrorMessage') };
                    }
                });

                if (result.warning) {
                    void Notify.show(this.notifications, new Notification(result.warning, 'warning'));
                }
            } finally {
                runInAction(() => (this.isLoading = false));
            }
        });

        // The text is known by now (see `checkShmaTime`).
        void this.checkShmaTime();
    }

    private toReaderSections(document: TextDocument): ReaderSection[] {
        let index = 0;

        return document.sections.map((section) => ({
            title: section.title,
            isTitleInPanel: section.isTitleInPanel,
            items: section.paragraphs.map((paragraph) => ({
                index: index++,
                paragraph,
                viewModel: isTextContent(paragraph.content) ? undefined : this.createSpecialViewModel(paragraph.content, paragraph),
            })),
        }));
    }

    /**
     * The view model of a special paragraph (`SpecialControlModel`), which the reader shows with the View registered for
     * its class (`VIEW_MODEL_VIEW_MAP`).
     */
    private createSpecialViewModel(kind: SpecialContentKind, paragraph: Paragraph): object {
        switch (kind) {
            case 'tefillin-mirror': {
                const mirror = this.mirrorFactory();
                mirror.setTitle(paragraph.title ?? '');
                return mirror;
            }
        }
    }
}
