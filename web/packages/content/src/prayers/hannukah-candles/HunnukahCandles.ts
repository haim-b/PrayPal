import { DayCritical, Nusach } from '@praypal/contracts';
import { csFormat } from '../cs';
import { instruction } from '../instructions';
import { ParagraphModel, RunModel } from '../models';
import { SpansPrayerBase } from '../PrayerBase';

export class HunnukahCandles extends SpansPrayerBase {
    static readonly textName = 'HannukahCandles';
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz, Nusach.Baladi, Nusach.Sfard];
    /** As in C#, the attribute isn't set, so the app ignores `isDayCritical`. */
    static readonly dayCritical = DayCritical.None;

    protected getTitle(): string {
        return this.A.HadlakatNerotHannukahTitle;
    }

    get isDayCritical(): boolean {
        return true;
    }

    protected async createOverride(): Promise<void> {
        const candleIndex = this.dayInfo.jewishCalendar.getDayOfChanukah();

        this.addInstruction(candleIndex);

        this.addBlessing(candleIndex);

        this.addHanerotHalalu();

        this.addMaozTzur();
    }

    private addInstruction(candleIndex: number): void {
        let lightingOrder = '';

        for (let i = 0; i < 8; i++) {
            lightingOrder += getCandleChar(candleIndex - i);
        }

        const candlesOrder = [new ParagraphModel(instruction(this.A.HannukahCandlesOrderInstruction)), new ParagraphModel(null, new RunModel(lightingOrder))];

        this.addSpanParagraphs(this.A.HannukahCandlesOrderTitle, candlesOrder);
    }

    private addBlessing(candleIndex: number): void {
        const candleName = (this.A as Record<string, string>)['HannukaCandle' + candleIndex];

        this.addSpan(csFormat(this.A.HannukahCandleBlessingTitle, candleName), this.T.HannukahCandlesBlessing);

        if (this.dayInfo.jewishCalendar.getJewishDayOfMonth() === 25) {
            this.addSpan(this.A.ShehecheyanuTitle, this.T.Shehecheyanu);
        }
    }

    protected addHanerotHalalu(): void {
        this.addSpan(this.A.HanerotHalaluTitle, this.T.HanerotHalalu);
    }

    private addMaozTzur(): void {
        this.addSpan(this.A.MaozTzurTitle, this.T.MaozTzur);
    }
}

function getCandleChar(candle: number): string {
    if (candle <= 0) {
        return String.fromCharCode(0x25cb);
    }

    return String.fromCharCode(0x2775 + candle);
}
