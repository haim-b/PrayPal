/** Ports of the bedtime Shma, Birkat Hamazon, Chanukah candles, Tfilat HaDerech and Iggeret HaRamban documents. */
import { JewishCalendar } from 'kosher-zmanim';
import { DayCritical, Nusach } from '@praypal/contracts';
import BooksJson from '../texts/Books.json';
import { csFormat } from './cs';
import { instruction } from './instructions';
import { ParagraphModel, RunModel } from './models';
import { ParagraphsPrayerBase, SpansPrayerBase } from './PrayerBase';

// ---- Bedtime Shma ----

export abstract class BedtimeShmaBase extends ParagraphsPrayerBase {
    static readonly textName = 'BedtimeShma';

    protected getTitle(): string {
        return this.A.BedtimeShmaTitle;
    }
}

export class BedtimeShmaAshkenazim extends BedtimeShmaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard, Nusach.Ashkenaz];

    protected async createOverride(): Promise<void> {
        const T = this.T;
        this.addText(T.BedtimeShma1);
        this.addText(T.KriatShma1);
        this.addText(T.VeyehiNoam);
        this.addText(T.BedtimeShma2);
        this.addText(T.BedtimeShma3);
        this.addText(T.BedtimeShma4);
        this.addText(T.BedtimeShma5);
        this.addText(T.BedtimeShma6);
        this.addText(T.BedtimeShma7);
        this.addText(T.BedtimeShma8);
        this.addText(this.P('Psalm128'));
        this.addText(T.BedtimeShma9);
        this.addText(T.BedtimeShma10);
    }
}

export class BedtimeShmaEdotHaMizrach extends BedtimeShmaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected async createOverride(): Promise<void> {
        const T = this.T;
        const E = this.ctx.edot;
        const env = this.ctx.env;
        const dayInfo = this.dayInfo;

        const afterChazot = env.now.getTime() >= env.nightChatzot.getTime();

        const bedtimeShma2 = afterChazot ? E.BedtimeShma2AfterChatzot : E.BedtimeShma2;

        let bedtimeShma6: string | null = null;

        try {
            const parts = E.BedtimeShma6.split('|');
            const index = dayInfo.jewishCalendar.getDayOfWeek() - 1;
            if (index >= 0 && index < parts.length) {
                bedtimeShma6 = csFormat(this.A.ThreeTimesInst_F0, parts[index]);
            }
        } catch {
            // As in C#: ignored.
        }

        this.addText(T.BedtimeShma1);
        this.addText(bedtimeShma2);
        this.addText(T.KriatShma1);
        this.addText(T.KriatShma2);
        this.addText(T.KriatShma3);
        this.addText(T.BedtimeShma3);
        this.addText(T.BedtimeShma4);
        this.addText(T.BedtimeShma5);

        if (dayInfo.isTachanunDay(Nusach.EdotMizrach) || afterChazot) {
            if (!afterChazot) {
                // As in C#, this is the Add(text, title) overload: the second Viduy text becomes the title.
                this.addText(T.Viduy1, T.Viduy2);
            } else if (dayInfo.isTachanunDay(Nusach.EdotMizrach)) {
                // The C# code meant to check the previous day here, but checks the same day.
                this.addText(T.Viduy1);
                this.addText(T.Viduy2);
            }
        }

        this.addText(T.AnnaBechoach);
        this.addText(bedtimeShma6 as string);
        this.addText(T.BedtimeShma7);
    }
}

// ---- Birkat Hamazon ----

export abstract class BirkatHamazonBase extends ParagraphsPrayerBase {
    static readonly textName = 'BirkatHamazon';

    protected async createOverride(): Promise<void> {
        this.addOpening();
        this.addPart1();
        this.addPart2();
        this.addPart3();
        this.addPart4();
        this.addEnding();
    }

    protected getTitle(): string {
        return this.A.BirkatHamazonTitle;
    }

    protected abstract addOpening(): void;

    private addPart1(): void {
        const T = this.T;
        const A = this.A;
        const dayInfo = this.dayInfo;

        this.addText(T.Zimmun, A.ZimmunTitle, true);

        this.addText(T.BirkatHamazon_P1, A.BirkatHamazonTitle);
        this.addText(T.BirkatHamazon_P2);

        if (dayInfo.yomTov === JewishCalendar.CHANUKAH) {
            this.addText(T.AlHanissimHannukah, A.AlHanissimHannukahTitle);
        } else if (dayInfo.yomTov === JewishCalendar.PURIM) {
            this.addText(T.AlHanissimPurim, A.AlHanissimPurimTitle);
        }

        this.addText(T.BirkatHamazon_P3);
        this.addText(T.BirkatHamazon_P4);

        const yaalehVeYavo = this.H.getYaalehVeYavo(dayInfo);

        if (yaalehVeYavo !== null) {
            this.items.push(yaalehVeYavo);
        }

        this.addText(T.BirkatHamazon_P5);
        this.addText(T.BirkatHamazon_P6);
        this.addText(T.BirkatHamazon_P7);
    }

    protected addPart2(): void {
        this.addText(this.T.BirkatHamazon_P8);
    }

    protected addPart3(): void {}

    protected addPart4(): void {
        const T = this.T;
        const dayInfo = this.dayInfo;
        const yomTov = dayInfo.yomTov;

        if (dayInfo.jewishCalendar.isRoshChodesh()) {
            this.addText(T.BirkatHamazon_RoshHodesh);
        } else if (yomTov === JewishCalendar.SUCCOS || yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTov === JewishCalendar.HOSHANA_RABBA) {
            this.addText(T.BirkatHamazon_Sukkot);
        }

        let magdil = T.Magdil;

        if (dayInfo.jewishCalendar.isRoshChodesh() || dayInfo.isCholHamoed || yomTov === JewishCalendar.CHANUKAH) {
            magdil = T.Migdol;
        }

        this.addStringFormat(T.BirkatHamazon_P10, magdil);
    }

    protected addEnding(): void {}
}

/** Named BirkatHamazonSfard in C# (in BirkatHamazonAshkenazim.cs); used for Sfard and Ashkenaz. */
export class BirkatHamazonSfard extends BirkatHamazonBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard, Nusach.Ashkenaz];

    protected addOpening(): void {
        if (this.dayInfo.isTachanunDay(Nusach.Sfard)) {
            this.addText(this.P('Psalm137'));
        } else {
            this.addText(this.P('Psalm126'));
        }
    }

    protected addPart3(): void {
        this.addText(this.T.BirkatHamazon_P9);
    }
}

export class BirkatHamazonEdotHaMizrach extends BirkatHamazonBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected addOpening(): void {
        this.addText(this.ctx.edot.BeforeBirkatHamazon, this.A.BlessingPreparation, true);
    }

    protected addPart2(): void {
        this.addText(this.T.BirkatHamazon_P8, this.A.BirkatHaoreach, true);
    }

    protected addEnding(): void {
        this.items.push(this.H.getOseShalom(this.dayInfo));
    }
}

// ---- Chanukah candles ----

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

export class HannukahCandlesEdotHaMizrach extends HunnukahCandles {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected addHanerotHalalu(): void {
        super.addHanerotHalalu();

        this.items.push(this.H.getPsalm(30));
    }
}

// ---- Tfilat HaDerech ----

export class TfilatHaderech extends ParagraphsPrayerBase {
    static readonly textName = 'TfilatHaDerech';
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz, Nusach.Baladi, Nusach.EdotMizrach, Nusach.Sfard];

    protected getTitle(): string {
        return this.A.TfilatHaderechTitle;
    }

    protected async createOverride(): Promise<void> {
        this.addText(this.T.TfilatHaderech);
    }
}

// ---- Iggeret HaRamban ----

/** The text was a string literal in the C# class; `npm run texts` extracts it to Books.json. */
export class IggerretHaramban extends ParagraphsPrayerBase {
    static readonly textName = 'IggerretHaramban';

    protected getTitle(): string {
        return this.A.IgerretHarambanTitle;
    }

    protected async createOverride(): Promise<void> {
        this.addText(BooksJson.IggerretHaramban, null, false);
    }
}
