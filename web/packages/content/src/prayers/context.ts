/**
 * What the ported documents read that the C# code took from statics, singletons and services:
 * the text providers (`CommonPrayerTextProvider.Current` and the `Instance` singletons), the resource classes
 * (`AppResources`, `CommonResources`, `Psalms`, the Torah books), `Settings`, `DateTime.Now`, and the
 * location/permission/time services some documents were constructed with.
 */
import type { Logger } from 'logger-interface';
import { Gender, Nusach, type PurimDays } from '@praypal/contracts';
import AppResourcesJson from '../texts/AppResources.json';
import CommonResourcesJson from '../texts/CommonResources.json';
import { genderTexts } from './gender-text';
import {
    AshkenazPrayerTextProvider,
    BaladiPrayerTextProvider,
    EdotHaMizrachPrayerTextProvider,
    SfardPrayerTextProvider,
    type CommonPrayerTextProvider,
    type TextResource,
} from './texts/text-providers.generated';

export type AppResources = typeof AppResourcesJson;
export type CommonResources = typeof CommonResourcesJson;
export type PsalmsTexts = Readonly<Record<string, string>>;

export interface TorahTexts {
    readonly Genesis: TextResource;
    readonly Exodus: TextResource;
    readonly Leviticus: TextResource;
    readonly Numbers: TextResource;
    readonly Deuteronomy: TextResource;
}

/** The loaded text resources (see `textResourceLoaders`). */
export interface ContentTexts {
    readonly PrayersSfard: TextResource;
    readonly PrayersAshkenaz: TextResource;
    readonly PrayersEdotMizrach: TextResource;
    readonly PrayersBaladi: TextResource;
    readonly Psalms: PsalmsTexts;
    /** Needed only by documents with a Torah reading (Shacharit, Mincha). */
    readonly torah?: TorahTexts;
    /** The fast-day Slichot, loaded with the Torah texts. Without them Shacharit has no Slichot. */
    readonly slichot?: TextResource;
    /** The Kinnot, loaded only on Tisha B'Av. Without them Arvit and Shacharit have no Kinnot. */
    readonly kinnot?: TextResource;
    /** Megillat Eicha ("Chapter1"… with "&" between verses), loaded with the Kinnot. Without it Arvit has no Eicha. */
    readonly eicha?: TextResource;
}

/** The app state and services a document can depend on. */
export interface PrayerEnvironment {
    /** The user's nusach (`Settings.Nusach`); picks `current`. */
    readonly nusach: Nusach;
    /** Whose wording the prayers have (issue #67); both when it isn't given. */
    readonly gender?: Gender;
    /** The prayer is in a mourner's house (issue #70), so there is no Tachanun. */
    readonly isInMourningHouse?: boolean;
    /** When Purim is celebrated (issue #71); on the 14th of Adar when it isn't given. */
    readonly purimDays?: PurimDays;
    /** `Settings.IsInIsrael`. */
    readonly isInIsrael: boolean;
    /** `Settings.ShowVeanenu`. The Amida turns it off once the rain season is over, so it is writable. */
    showVeanenu: boolean;
    /** `DateTime.Now`, which a few documents read. */
    readonly now: Date;
    /** Tonight's Chatzot, for the Edot HaMizrach bedtime Shma. */
    readonly nightChatzot: Date;
    /** `ILocationService.IsActive`, and whether a position is available (the Omer count warns otherwise). */
    readonly isLocationActive: boolean;
    readonly hasLocation: boolean;
    /** Asks for the camera, for the tefillin mirror (`IPermissionsService.RequestAsync(Camera)`). */
    requestCamera(): Promise<boolean>;
    readonly logger: Logger;
}

export class ContentContext {
    readonly app: AppResources = AppResourcesJson;
    readonly common: CommonResources = CommonResourcesJson;
    readonly psalms: PsalmsTexts;

    /** `CommonPrayerTextProvider.Current`. */
    readonly current: CommonPrayerTextProvider;
    /** The singletons the C# code used directly: `AshkenazPrayerTextProvider.Instance` and so on. */
    readonly ashkenaz: AshkenazPrayerTextProvider;
    readonly edot: EdotHaMizrachPrayerTextProvider;
    readonly baladi: BaladiPrayerTextProvider;

    private readonly texts: ContentTexts;

    constructor(
        allTexts: ContentTexts,
        readonly env: PrayerEnvironment,
    ) {
        const gender = env.gender ?? Gender.Both;
        const texts: ContentTexts = {
            ...allTexts,
            PrayersSfard: genderTexts(allTexts.PrayersSfard, gender),
            PrayersAshkenaz: genderTexts(allTexts.PrayersAshkenaz, gender),
            PrayersEdotMizrach: genderTexts(allTexts.PrayersEdotMizrach, gender),
            PrayersBaladi: genderTexts(allTexts.PrayersBaladi, gender),
        };
        this.texts = texts;
        this.psalms = texts.Psalms;
        this.ashkenaz = new AshkenazPrayerTextProvider(texts.PrayersSfard, texts.PrayersAshkenaz);
        this.edot = new EdotHaMizrachPrayerTextProvider(texts.PrayersSfard, texts.PrayersEdotMizrach);
        this.baladi = new BaladiPrayerTextProvider(texts.PrayersSfard, texts.PrayersBaladi);

        // PrayersHelper.SetPrayerTextProvider
        switch (env.nusach) {
            case Nusach.Ashkenaz:
                this.current = this.ashkenaz;
                break;
            case Nusach.EdotMizrach:
                this.current = this.edot;
                break;
            case Nusach.Baladi:
                this.current = this.baladi;
                break;
            case Nusach.Sfard:
            default:
                this.current = new SfardPrayerTextProvider(texts.PrayersSfard);
                break;
        }
    }

    get torah(): TorahTexts {
        if (!this.texts.torah) {
            throw new Error('The Torah texts were not loaded.');
        }
        return this.texts.torah;
    }

    /** A fast's Slichot (`## title` sections), or undefined when that fast has none or they weren't loaded. */
    slichotText(fast: string): string | undefined {
        return this.texts.slichot?.[fast];
    }

    get slichotTitle(): string {
        return this.texts.slichot?.Title ?? '';
    }

    /** A set of Kinnot (`## title` sections, one per kinnah), or undefined when it isn't there or wasn't loaded. */
    kinnotText(set: string): string | undefined {
        return this.texts.kinnot?.[set];
    }

    /** A set's span title: its own (as "קינות לפני ערבית"), else "קינות". */
    kinnotTitle(set: string): string {
        return this.texts.kinnot?.[`${set}Title`] ?? this.texts.kinnot?.Title ?? '';
    }

    /**
     * A text of the user's nusach that the C# app didn't have, so its generated provider has no property for it (such
     * as Kiddush Levanah's, issue #58): the nusach's own, else Sfard's, like the providers. Throws when missing.
     */
    nusachText(key: string): string {
        const own = {
            [Nusach.Sfard]: undefined,
            [Nusach.Ashkenaz]: this.texts.PrayersAshkenaz,
            [Nusach.EdotMizrach]: this.texts.PrayersEdotMizrach,
            [Nusach.Baladi]: this.texts.PrayersBaladi,
        }[this.env.nusach];
        const value = own?.[key] ?? this.texts.PrayersSfard[key];
        if (value === undefined) {
            throw new Error(`Missing prayer text: ${key}`);
        }
        return value;
    }

    /** Megillat Eicha's chapters, each its verses (issue #57), or undefined when it wasn't loaded. */
    get eichaChapters(): string[][] | undefined {
        const eicha = this.texts.eicha;
        return eicha && [1, 2, 3, 4, 5].map((n) => eicha[`Chapter${n}`].split('&').filter((verse) => verse !== ''));
    }

    /** `Psalms.ResourceManager.GetString(name)`: undefined when missing. */
    psalm(name: string): string | undefined {
        return this.psalms[name];
    }

    /** `Psalms.Psalm30` and so on: throws when missing, so a typo can't silently drop text. */
    P(name: string): string {
        const value = this.psalms[name];
        if (value === undefined) {
            throw new Error(`Missing psalm text: ${name}`);
        }
        return value;
    }
}
