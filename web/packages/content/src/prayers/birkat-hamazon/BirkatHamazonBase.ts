import { JewishCalendar } from 'kosher-zmanim';
import { ParagraphsPrayerBase } from '../PrayerBase';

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

        this.addDayHarachaman();

        let magdil = T.Magdil;

        if (dayInfo.jewishCalendar.isRoshChodesh() || dayInfo.isCholHamoed || yomTov === JewishCalendar.CHANUKAH) {
            magdil = T.Migdol;
        }

        this.addStringFormat(T.BirkatHamazon_P10, magdil);
    }

    /** The הרחמן for Rosh Chodesh or Sukkot. */
    protected addDayHarachaman(): void {
        const yomTov = this.dayInfo.yomTov;

        if (this.dayInfo.jewishCalendar.isRoshChodesh()) {
            this.addText(this.T.BirkatHamazon_RoshHodesh);
        } else if (yomTov === JewishCalendar.SUCCOS || yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTov === JewishCalendar.HOSHANA_RABBA) {
            this.addText(this.T.BirkatHamazon_Sukkot);
        }
    }

    protected addEnding(): void {}
}
