/** The blessing composed on the Me'ein Shalosh screen (`MeeinShaloshPageViewModel.cs`). */
import { JewishCalendar } from 'kosher-zmanim';
import { Nusach } from '@praypal/contracts';
import { legacyYomTovIndex } from '../day/calendar';
import type { ContentContext } from './context';
import { csFormat } from './cs';

/** What the user ate. The `...Israel` choices pick the endings for produce of the Land of Israel. */
export interface MeeinShaloshChoices {
    readonly mezonot: boolean;
    readonly mezonotIsrael: boolean;
    readonly geffen: boolean;
    readonly geffenIsrael: boolean;
    readonly fruit: boolean;
    readonly fruitIsrael: boolean;
}

export const NO_MEEIN_SHALOSH_CHOICES: MeeinShaloshChoices = {
    mezonot: false,
    mezonotIsrael: false,
    geffen: false,
    geffenIsrael: false,
    fruit: false,
    fruitIsrael: false,
};

/**
 * The day's blessing with three slots left open: `{0}` the foods, `{1}` their endings, `{2}` the extra
 * Edot HaMizrach endings. Adds the Rosh Chodesh, Pesach or Sukkot mention (not Shabbat or Yom Tov, as in C#).
 */
export function getMeeinShaloshFormat(ctx: ContentContext, jc: JewishCalendar): string {
    const t = ctx.current;
    const yomTovIndex = legacyYomTovIndex(jc);
    let dayMention = '';

    if (jc.isRoshChodesh()) {
        dayMention = t.MeeinShaloshRoshChodesh;
    } else if (yomTovIndex === JewishCalendar.CHOL_HAMOED_PESACH) {
        dayMention = t.MeeinShaloshPesach;
    } else if (yomTovIndex === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTovIndex === JewishCalendar.HOSHANA_RABBA) {
        dayMention = t.MeeinShaloshSukkot;
    }

    return csFormat(t.MeeinShalosh, '{0}', dayMention, '{1}', '{2}');
}

/** The blessing for the chosen foods, or undefined when nothing is chosen. */
export function buildMeeinShalosh(ctx: ContentContext, format: string, choices: MeeinShaloshChoices): string | undefined {
    const t = ctx.current;
    const part1: string[] = [];
    const part2: string[] = [];
    const part3: string[] = [];

    const and = ' ' + ctx.app.And;

    if (ctx.env.nusach === Nusach.Baladi) {
        // Baladi's has one ending for each kind; wine's is as the fruit's.
        const endings = new Set<string>();
        if (choices.mezonot) {
            part1.push(t.MeeinShaloshMichya1);
            endings.add(ctx.nusachText('MeeinShaloshMichyaEnding'));
        }
        if (choices.geffen) {
            part1.push(t.MeeinShaloshGeffen1);
            endings.add(ctx.nusachText(choices.geffenIsrael ? 'MeeinShaloshFruitEndingIsrael' : 'MeeinShaloshFruitEnding'));
        }
        if (choices.fruit) {
            part1.push(t.MeeinShaloshFruit1);
            endings.add(ctx.nusachText(choices.fruitIsrael ? 'MeeinShaloshFruitEndingIsrael' : 'MeeinShaloshFruitEnding'));
        }
        return part1.length === 0 ? undefined : csFormat(format, part1.join(and), [...endings].join(' '));
    }

    if (choices.mezonot) {
        part1.push(t.MeeinShaloshMichya1);
        part2.push(choices.mezonotIsrael ? t.MeeinShaloshMichya2Israel : t.MeeinShaloshMichya2);
        part3.push(choices.mezonotIsrael ? ctx.edot.MeeinShaloshMichya3Israel : ctx.edot.MeeinShaloshMichya3);
    }

    if (choices.geffen) {
        part1.push(t.MeeinShaloshGeffen1);
        const ending = choices.geffenIsrael ? t.MeeinShaloshGeffen2Israel : t.MeeinShaloshGeffen2;
        part2.push(ending);
        part3.push(ending);
    }

    if (choices.fruit) {
        part1.push(t.MeeinShaloshFruit1);
        const ending = choices.fruitIsrael ? t.MeeinShaloshFruit2Israel : t.MeeinShaloshFruit2;
        part2.push(ending);
        part3.push(ending);
    }

    if (part1.length === 0) {
        return undefined;
    }

    const edotPart = ctx.env.nusach === Nusach.EdotMizrach ? part3.join(' ') : undefined;

    return csFormat(format, part1.join(and), part2.join(' '), edotPart);
}

/** Whether the screen offers the "of the Land of Israel" choice for mezonot (Edot HaMizrach only). */
export function showsMezonotOfIsrael(nusach: Nusach, choices: MeeinShaloshChoices): boolean {
    return nusach === Nusach.EdotMizrach && choices.mezonot;
}
