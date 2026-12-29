import { JewishCalendar } from 'kosher-zmanim';
import { Prayer, type ParagraphPart } from '@praypal/contracts';
import { csFormat } from '../cs';
import type { ContentContext } from '../context';
import { ParagraphModel, RunModel } from '../models';
import { ParagraphsPrayerBase } from '../PrayerBase';
import { createParagraphForStringFormatArgs } from '../PrayersHelper';

export abstract class ShmoneEsreBase extends ParagraphsPrayerBase {
    constructor(
        ctx: ContentContext,
        protected readonly prayer: Prayer,
    ) {
        super(ctx);
        this.title = this.getTitle();
    }

    protected async createOverride(): Promise<void> {
        this.addOpening();

        this.addPart1();

        this.addPart2();

        if (this.prayer !== Prayer.Mussaf) {
            this.addPart3();

            this.addParts4To15();

            this.addPart16();
        } else {
            this.addPart3Musaf();
            this.addMusafMiddleBlessing1();

            if (!this.dayInfo.jewishCalendar.isRoshChodesh()) {
                // IF not Rosh Chodesh, we're on a holiday:
                this.addMussafHolidayPart();
            }
        }

        this.addPart17();

        this.addModim();

        this.addAlHanissim();

        this.addPart18();

        this.addBirkatCohanim();

        this.addPart19();

        this.addEnding1();

        this.addSilentOnly(() => {
            this.addText(this.T.ElokayNezor);

            this.addOseShalom();

            this.addEnding2();
        });
    }

    /** Adds what the individual says and the chazan's repetition doesn't have (issue #61). Arvit has no repetition. */
    protected addSilentOnly(add: () => void): void {
        const start = this.items.length;
        add();

        if (this.prayer !== Prayer.Arvit) {
            this.items.slice(start).forEach((p) => (p.isSilentOnly = true));
        }
    }

    /** Adds what only the chazan's repetition has, marked for the praying modes (issue #70). */
    protected addPart(part: ParagraphPart, add: () => void): void {
        const start = this.items.length;
        add();
        this.items.slice(start).forEach((p) => (p.part = part));
    }

    protected addOpening(): void {
        this.addText(this.T.SfatayTiftach);
    }

    protected addPart1(): void {
        if (!this.dayInfo.aseretYameyTshuva) {
            this.addText(csFormat(this.T.SE01, ''));
        } else {
            this.addStringFormat(this.T.SE01, this.T.SE01AYT, true, true);
        }
    }

    protected addPart2(): void {
        const texts = csFormat(this.T.SE02, '|', '|').split('|');

        if (texts.length < 2) {
            return;
        }

        const p = new ParagraphModel(texts[0]);

        if (this.dayInfo.isMoridHatal) {
            p.add(new RunModel(this.T.SE02Summer, false, true));
        } else {
            p.add(new RunModel(this.T.SE02Winter, false, true));
        }

        if (texts[1]) {
            p.add(texts[1]);
        }

        if (this.dayInfo.aseretYameyTshuva) {
            p.add(new RunModel(this.T.SE02AYT, true));
        }

        if (texts[2]) {
            p.add(texts[2]);
        }

        this.items.push(p);
    }

    protected addPart3(): void {
        if (this.prayer !== Prayer.Arvit) {
            this.addPart('repetition', () => this.addText(this.T.Kdusha, this.A.KdushaTitle, true));
        }

        this.addStringFormat(
            this.T.SE03,
            this.dayInfo.aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael,
            this.dayInfo.aseretYameyTshuva,
        );
    }

    protected addParts4To15(): void {
        const showAttaChonantanu = this.prayer === Prayer.Arvit && this.dayInfo.showAttaChonantanu;
        const aseretYameyTshuva = this.dayInfo.aseretYameyTshuva;

        this.addStringFormat(this.T.SE04, showAttaChonantanu ? this.T.SE04Havdalah : '', false, true);

        this.addText(this.T.SE05);
        this.addText(this.T.SE06);
        this.addText(this.T.SE07);

        if ((this.prayer === Prayer.Mincha || this.prayer === Prayer.Shacharit) && this.dayInfo.teanit) {
            this.addPart('repetition', () => this.addText(csFormat(this.T.Anenu, this.T.AnenuEnding), this.A.InHazarahTitle));
        }

        this.addText(this.T.SE08);

        this.addBirkatHaShanim();

        this.addText(this.T.SE10);

        this.addStringFormat(this.T.SE11, aseretYameyTshuva ? this.T.SE11Aseret : this.T.SE11Regular, false, aseretYameyTshuva);

        this.addText(this.T.SE12);
        this.addText(this.T.SE13);

        this.addPart14(this.dayInfo.yomTov === JewishCalendar.TISHA_BEAV);

        this.addText(this.T.SE15);
    }

    protected addPart14(isAv9th: boolean): void {
        this.addStringFormat(this.T.SE14, isAv9th ? this.T.Nachem : this.T.SE14B, false, isAv9th);
    }

    protected addBirkatHaShanim(): void {
        let arg: string;

        if (this.dayInfo.isVetenBracha(this.ctx.env.now)) {
            arg = this.T.SE09Summer;
            this.ctx.env.showVeanenu = false;
        } else {
            arg = this.T.SE09Winter;
        }

        const p = createParagraphForStringFormatArgs(this.T.SE09, new RunModel(arg, false, true));

        this.items.push(p!);
    }

    protected abstract addPart16(): void;

    private addPart17(): void {
        this.addText(this.T.SE17);

        if (this.prayer !== Prayer.Mussaf) {
            // In Mussaf we don't say Yaaleh VeYavo
            const yaalehVeYavo = this.H.getYaalehVeYavo(this.dayInfo);

            if (yaalehVeYavo !== null) {
                this.items.push(yaalehVeYavo);
            }
        }

        this.addText(this.T.SE17B);
    }

    private addModim(): void {
        this.addText(this.T.Modim);

        if (this.prayer !== Prayer.Arvit) {
            this.addPart('congregation', () => this.addText(this.T.ModimDeRabanan, this.A.ModimDeRabananTitle, true));
        }
    }

    protected addAlHanissim(): void {
        if (this.dayInfo.yomTov === JewishCalendar.CHANUKAH) {
            this.addText(this.T.AlHanissimHannukah, this.A.AlHanissimHannukahTitle);
        } else if (this.dayInfo.yomTov === JewishCalendar.PURIM) {
            this.addText(this.T.AlHanissimPurim, this.A.AlHanissimPurimTitle);
        }
    }

    private addPart18(): void {
        this.addStringFormat(this.T.SE18, this.dayInfo.aseretYameyTshuva ? this.T.SE18AYT : '', this.dayInfo.aseretYameyTshuva);
    }

    private addBirkatCohanim(): void {
        let shouldAdd = false;
        let title: string | null = null;

        if (this.prayer === Prayer.Shacharit || this.prayer === Prayer.Mussaf) {
            shouldAdd = true;
            title = this.A.BirkatCohanimTitle;
        } else if (this.isMinchaInTeanit && this.dayInfo.yomTov !== JewishCalendar.TISHA_BEAV) {
            shouldAdd = true;
            title = this.A.BirkatCohanimInTeanitTitle;
        }

        if (shouldAdd) {
            this.addPart('repetition', () => this.addText(this.T.BirkatCohanim, title, true));
        }
    }

    protected addPart19(): void {
        this.addStringFormat(this.T.SE19, this.dayInfo.aseretYameyTshuva ? this.T.SE19AYT : '', this.dayInfo.aseretYameyTshuva);
    }

    private addEnding1(): void {
        this.addText(this.T.Yhiu);
    }

    private addOseShalom(): void {
        this.items.push(this.H.getOseShalom(this.dayInfo));
    }

    protected addEnding2(): void {
        this.addText(this.T.SE_End);
    }

    protected get isMinchaInTeanit(): boolean {
        return this.prayer === Prayer.Mincha && this.dayInfo.teanit;
    }

    protected getTitle(): string | null | undefined {
        // Called by the base constructor before `prayer` is set, like C#; the constructor sets the title again.
        return this.prayer === Prayer.Mussaf ? this.A.MussafTitle : this.A.SE_Title;
    }

    get isPart9Bold(): boolean {
        return true;
    }

    protected abstract addPart3Musaf(): void;

    private addMusafMiddleBlessing1(): void {
        if (this.dayInfo.jewishCalendar.isRoshChodesh()) {
            this.addText(this.T.MussafRoshChodeshSE1);
            this.addStringFormat(this.T.MussafRoshChodeshSE2, this.dayInfo.isIbburTime ? this.T.MussafRoshChodeshInIbbur : '');
        } else {
            const [holidayText1, holidayText2] = this.getMussafHolidayTexts();

            this.addStringFormat(this.T.MusasfCholHamoed1, holidayText1);
            this.addStringFormat(this.T.MusasfCholHamoed2, holidayText2);
        }
    }

    /** The holiday's name in each of the two middle texts. */
    protected getMussafHolidayTexts(): readonly [string | null, string | null] {
        if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            return [this.T.MussafPesach1, this.T.YaalehVeyavoPesach];
        } else if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || this.dayInfo.yomTov === JewishCalendar.HOSHANA_RABBA) {
            return [this.T.MussafSukkot1, this.T.YaalehVeyavoSukkot];
        }

        return [null, null];
    }

    protected addMussafHolidayPart(): void {
        this.addText(this.T.MusasfCholHamoed3);
        this.addText(this.T.MusasfCholHamoed4);
    }
}
