import { Nusach, Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { ParagraphModel, SpanModel } from '../models';
import { ShmoneEsreBaladi, ShmoneEsreBase } from '../shmone-esre';
import { ArvitKinnot } from './ArvitBase';
import { ArvitEdotHaMizrach } from './ArvitEdotHaMizrach';

/**
 * Nusach Baladi, in the order of the Tiklal. The Xamarin app had no Baladi Arvit (issue #47).
 */
export class ArvitBaladi extends ArvitEdotHaMizrach {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** Issue #38: Kinnot before Arvit, and once it's over (after Aleinu); Eicha after למי אבכה (#57). */
    protected kinnotSets(): ArvitKinnot {
        return { beforeArvit: 'BaladiBeforeArvit', atEnd: 'BaladiNight', eicha: { at: 'atEnd', afterFirstSection: true } };
    }

    /** Only on Rosh Chodesh: the piyyut שער הרחמים and ברכי נפשי. */
    protected addVersesBeforeArvit(): void {
        if (this.dayInfo.jewishCalendar.isRoshChodesh()) {
            this.addSpan(this.A.ShaarHarachamimTitle, ...this.ctx.nusachText('ShaarHarachamim').split('\n\n'));
            this.addSpan(this.A.BarchiNafshiTitle, this.P('Psalm104'));
        }
    }

    /**
     * Baladi's Barchu has a line for the individual, and those who say "ברוך ה' לעולם" after Hashkiveinu do so in
     * Israel too.
     */
    protected getShmaAndBlessings(): string[] {
        const texts = super.getShmaAndBlessings().map((text) => (text === this.T.Barchu ? this.ctx.baladi.BarchuShacharit : text));
        return [...texts, this.T.InArvitInChul];
    }

    /** After the full Kaddish: the Omer, the psalms, and רבי חנניא with its Kaddish. */
    protected addPsalm121(): void {
        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }

        this.items.push(this.H.getPsalm(8));
        this.addSpan(this.A.Psalm121Title, this.P('Psalm121'));
        this.addSpanParagraphs(this.A.KadishDerabananTitle, [
            new ParagraphModel(this.ctx.baladi.RabbiHananya),
            ...this.H.getKadishDerabanan(this.dayInfo, false),
        ]);
    }

    protected addEnding(): void {
        this.addSpan(this.A.AleinuLeshabeachTitle, this.T.Barchu, this.T.AleinuLeshabeach, this.ctx.nusachText('AfterAleinu'));
    }

    /** The count in Aramaic, with yesterday's before it. */
    protected addSfiratHaOmer(): void {
        const counts = this.ctx.nusachText('OmerCounts').split('|');
        const day = this.dayInfo.dayOfOmer;
        const span = new SpanModel(this.A.OmerCountTitle);

        if (day > 1) {
            // "הַאיְדַּנָא <the number> בְּעוּמְרָא…": only the number.
            const words = counts[day - 2].split(' ');
            const end = words.findIndex((word) => word.startsWith('בְּעוּמְרָא'));
            span.add(csFormat(this.ctx.nusachText('OmerYesterday_F0'), words.slice(1, end).join(' ')));
        }

        span.add(this.T.SfiratHaOmerBlessing, counts[day - 1], this.T.AfterSfiratHaOmer1, this.P('Psalm67'));

        this.items.push(span);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, Prayer.Arvit);
    }
}
