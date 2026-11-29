import { Nusach, Prayer } from '@praypal/contracts';
import { ShmoneEsreBaladi, ShmoneEsreBase } from '../shmone-esre';
import type { EdotHaMizrachPrayerTextProvider } from '../texts/text-providers.generated';
import { ArvitKinnot } from './ArvitBase';
import { ArvitEdotHaMizrach } from './ArvitEdotHaMizrach';

/**
 * Nusach Baladi, in the Edot HaMizrach order with the Baladi texts. The Xamarin app had no Baladi Arvit (issue #47).
 */
export class ArvitBaladi extends ArvitEdotHaMizrach {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** Issue #38: Kinnot before Arvit, and once it's over (after Aleinu); Eicha after למי אבכה (#57). */
    protected kinnotSets(): ArvitKinnot {
        return { beforeArvit: 'BaladiBeforeArvit', atEnd: 'BaladiNight', eicha: { at: 'atEnd', afterFirstSection: true } };
    }

    protected get nusachTexts(): EdotHaMizrachPrayerTextProvider {
        return this.ctx.baladi;
    }

    /** Baladi say "ברוך ה' לעולם" after Hashkiveinu always, in Israel too. */
    protected getShmaAndBlessings(): string[] {
        return [...super.getShmaAndBlessings(), this.T.InArvitInChul];
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, Prayer.Arvit);
    }
}
