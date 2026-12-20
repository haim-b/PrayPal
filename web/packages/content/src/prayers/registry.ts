/**
 * The documents the app can show, replacing Autofac's scan of `[TextName]`/`[Nusach]` attributes.
 * A text name plus the user's nusach picks one entry (`TextPresenterViewModel.GenerateContentAsync`).
 */
import { DayCritical, Nusach, type TextName } from '@praypal/contracts';
import { ArvitAshkenaz, ArvitBaladi, ArvitEdotHaMizrach, ArvitSfard } from './arvit';
import { BedtimeShmaAshkenazim, BedtimeShmaBaladi, BedtimeShmaEdotHaMizrach } from './bedtime-shma';
import { BirkatHamazonBaladi, BirkatHamazonEdotHaMizrach, BirkatHamazonSfard } from './birkat-hamazon';
import type { ContentContext } from './context';
import { HannukahCandlesBaladi, HannukahCandlesEdotHaMizrach, HunnukahCandles } from './hannukah-candles';
import {
    KiddushLevanahAshkenaz,
    KiddushLevanahBaladi,
    KiddushLevanahEdotHaMizrach,
    KiddushLevanahSfard,
} from './kiddush-levanah';
import { MinchaAshkenaz, MinchaBaladi, MinchaEdotHaMizrach, MinchaSfard } from './mincha';
import { IggerretHaramban } from './other-texts';
import type { PrayerBase } from './PrayerBase';
import { PsalmsBook } from './psalms';
import { ShacharitAshkenaz, ShacharitBaladi, ShacharitEdotHaMizrach, ShacharitSfard } from './shacharit';
import { TfilatHaderech, TfilatHaderechBaladi } from './tfilat-haderech';
import { TorahBook } from './torah-book';

export interface DocumentEntry {
    readonly name: TextName;
    /** The C# class name, for diagnostics and golden files. */
    readonly className: string;
    /** Undefined: every nusach (no `[Nusach]` attribute). */
    readonly nusachs?: readonly Nusach[];
    /**
     * How the text picks its Hebrew day around the change of day (`getDayInfo`). The Xamarin app never registered its
     * `[DayCritical]` metadata, so it always used `None`.
     */
    readonly dayCritical: DayCritical;
    /** The document reads the Torah books (Torah reading). */
    readonly needsTorah: boolean;
    /** Takes a text parameter (`ICustomizedPrayer`). */
    readonly hasParameter: boolean;
    create(ctx: ContentContext, parameter?: string): PrayerBase<never>;
}

type DocumentClass = (new (ctx: ContentContext) => unknown) & { name: string; nusachs?: readonly Nusach[] };

function entry(
    name: TextName,
    type: DocumentClass,
    options: { dayCritical?: DayCritical; needsTorah?: boolean; hasParameter?: boolean } = {},
): DocumentEntry {
    return {
        name,
        className: type.name,
        nusachs: type.nusachs,
        dayCritical: options.dayCritical ?? DayCritical.None,
        needsTorah: options.needsTorah ?? false,
        hasParameter: options.hasParameter ?? false,
        create(ctx, parameter) {
            const doc = new type(ctx) as PrayerBase<never>;
            if (options.hasParameter) {
                (doc as unknown as { contentGenerationParameter?: string }).contentGenerationParameter = parameter;
            }
            return doc;
        },
    };
}

export const documentRegistry: readonly DocumentEntry[] = [
    entry('Shacharit', ShacharitSfard, { needsTorah: true }),
    entry('Shacharit', ShacharitAshkenaz, { needsTorah: true }),
    entry('Shacharit', ShacharitEdotHaMizrach, { needsTorah: true }),
    entry('Shacharit', ShacharitBaladi, { needsTorah: true }),
    entry('Mincha', MinchaSfard, { needsTorah: true, dayCritical: DayCritical.PrevDay }),
    entry('Mincha', MinchaAshkenaz, { needsTorah: true, dayCritical: DayCritical.PrevDay }),
    entry('Mincha', MinchaEdotHaMizrach, { needsTorah: true, dayCritical: DayCritical.PrevDay }),
    entry('Mincha', MinchaBaladi, { needsTorah: true, dayCritical: DayCritical.PrevDay }),
    entry('Arvit', ArvitSfard, { dayCritical: DayCritical.NextDay }),
    entry('Arvit', ArvitAshkenaz, { dayCritical: DayCritical.NextDay }),
    entry('Arvit', ArvitEdotHaMizrach, { dayCritical: DayCritical.NextDay }),
    entry('Arvit', ArvitBaladi, { dayCritical: DayCritical.NextDay }),
    entry('BedtimeShma', BedtimeShmaAshkenazim, { dayCritical: DayCritical.NextDay }),
    entry('BedtimeShma', BedtimeShmaEdotHaMizrach, { dayCritical: DayCritical.NextDay }),
    entry('BedtimeShma', BedtimeShmaBaladi, { dayCritical: DayCritical.NextDay }),
    entry('BirkatHamazon', BirkatHamazonSfard, { dayCritical: DayCritical.MealStart }),
    entry('BirkatHamazon', BirkatHamazonEdotHaMizrach, { dayCritical: DayCritical.MealStart }),
    entry('BirkatHamazon', BirkatHamazonBaladi, { dayCritical: DayCritical.MealStart }),
    entry('HannukahCandles', HunnukahCandles, { dayCritical: DayCritical.Candles }),
    entry('HannukahCandles', HannukahCandlesEdotHaMizrach, { dayCritical: DayCritical.Candles }),
    entry('HannukahCandles', HannukahCandlesBaladi, { dayCritical: DayCritical.Candles }),
    entry('TfilatHaDerech', TfilatHaderech),
    entry('TfilatHaDerech', TfilatHaderechBaladi),
    entry('KiddushLevanah', KiddushLevanahSfard),
    entry('KiddushLevanah', KiddushLevanahAshkenaz),
    entry('KiddushLevanah', KiddushLevanahEdotHaMizrach),
    entry('KiddushLevanah', KiddushLevanahBaladi),
    entry('IggerretHaramban', IggerretHaramban),
    entry('Psalms', PsalmsBook, { hasParameter: true }),
    entry('Torah', TorahBook, { hasParameter: true, needsTorah: true }),
];

/** The document for a text name and nusach, or undefined if that nusach has none. */
export function findDocument(name: string, nusach: Nusach): DocumentEntry | undefined {
    const matches = documentRegistry.filter((d) => d.name === name && (d.nusachs === undefined || d.nusachs.includes(nusach)));
    return matches.length === 1 ? matches[0] : undefined;
}
