import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { computed, makeObservable, observable, runInAction } from 'mobx';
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
import { BookNames, isTextContent, ScreenWakeService, type Paragraph, type SpecialContentKind, type TextDocument } from '@praypal/contracts';
import { t } from '../../../i18n';
import { PrayersManager } from '../../../managers/prayers/PrayersManager';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { PageViewModelBase } from '../../common/PageViewModelBase';
import { CompassViewModel } from '../prayer-direction/CompassViewModel';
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
    @observable.ref document: TextDocument | undefined = undefined;
    @observable.ref sections: readonly ReaderSection[] = [];
    @observable isLoading = false;
    /** Shown above the text when it failed part way, or the text itself has a notice. */
    @observable message: { level: 'warning' | 'error'; text: string } | undefined = undefined;

    /** The compass of the prayer direction dialog (issue #60); it runs only while the dialog shows it. */
    readonly compass: CompassViewModel;

    textName = '';
    textParam: string | undefined;
    /** The paragraph to scroll to when the text is shown (`StartFromParagraphIndex`). */
    startAtParagraph: number | undefined;
    readonly useLargeFont: boolean;

    private generated = false;

    constructor(
        @inject(PrayersManager) private readonly prayersManager: PrayersManager,
        @inject(SettingsManager) settingsManager: SettingsManager,
        @inject(factory(TefillinMirrorViewModel)) private readonly mirrorFactory: () => TefillinMirrorViewModel,
        @inject(factory(CompassViewModel)) compassFactory: () => CompassViewModel,
        @inject(NotificationsInteractionManager) private readonly notifications: InteractionManager,
        @inject(ScreenWakeService) private readonly screenWake: ScreenWakeService,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        this.compass = compassFactory();
        this.useLargeFont = settingsManager.get('useLargeFont');
        makeObservable(this);
        // Within a prayer the screen stays on; elsewhere the device's own timeout applies (issue #50).
        handleActiveAwareWithCallback(
            this,
            () => {
                void this.screenWake.keepOn();
                void this.generate();
            },
            () => void this.screenWake.allowSleep(),
        );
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

    /** Psalms lists its chapters as a grid of short titles (`UseCompactZoomedOutItems`). */
    get useCompactJumpList(): boolean {
        return this.textName === BookNames.Psalms;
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

    private async generate(): Promise<void> {
        // Activation repeats when the view remounts; the text is built once.
        if (this.generated) {
            return;
        }
        this.generated = true;

        await this.runLongWork(async () => {
            runInAction(() => (this.isLoading = true));
            try {
                const result = await this.prayersManager.generate(this.textName, this.textParam);
                const sections = this.toReaderSections(result.document);

                runInAction(() => {
                    this.document = result.document;
                    this.sections = sections;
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
    }

    private toReaderSections(document: TextDocument): ReaderSection[] {
        let index = 0;

        return document.sections.map((section) => ({
            title: section.title,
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
