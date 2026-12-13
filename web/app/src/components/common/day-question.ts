import { InteractionResponse, type InteractionManager } from 'mvvm-mobx';
import { formatHebrewDate, getMoedTitleKey, type DayJewishInfo } from '@praypal/content';
import { t, tf } from '../../i18n';
import type { DayQuestion } from '../../managers/prayers/PrayersManager';

const EARLIER = 'earlier';
const LATER = 'later';

/** A day as the user knows it: its Hebrew date, and its holiday or Rosh Chodesh. */
export function dayLabel(day: DayJewishInfo): string {
    const jc = day.jewishCalendar;
    const notes = [getMoedTitleKey(jc, false), jc.isRoshChodesh() ? 'RoshChodeshTitle' : undefined]
        .filter((key): key is string => !!key)
        .map(t);

    return [formatHebrewDate(jc), ...notes].join(', ');
}

/**
 * Asks which of two days a text is for (`DayQuestion`). Closing the dialog keeps the later day, which the text was
 * built for.
 */
export async function askDay(interactionManager: InteractionManager, question: DayQuestion): Promise<DayJewishInfo> {
    const [earlier, later] = question.days;
    const isMeal = question.kind === 'mealStart';
    const label = (key: string, day: DayJewishInfo) => (isMeal ? tf(key, dayLabel(day)) : dayLabel(day));

    const answer = await interactionManager.requestInteraction({
        title: t(isMeal ? 'MealStartQuestionTitle' : 'ChanukahNightQuestionTitle'),
        content: t(isMeal ? 'MealStartQuestionContent' : 'ChanukahNightQuestionContent'),
        responses: [
            new InteractionResponse(EARLIER, label('MealStartedBeforeSunset', earlier)),
            new InteractionResponse(LATER, label('MealStartedAfterSunset', later)),
        ],
        defaultActionId: LATER,
        cancelActionId: LATER,
    });

    return answer === EARLIER ? earlier : later;
}
