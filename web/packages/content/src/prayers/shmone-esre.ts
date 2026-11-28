/** Ports of `ShmoneEsre/*.cs`. */
import { JewishCalendar } from 'kosher-zmanim';
import { Prayer } from '@praypal/contracts';
import { csFormat } from './cs';
import type { ContentContext } from './context';
import { ParagraphModel, RunModel } from './models';
import { ParagraphsPrayerBase } from './PrayerBase';
import { createParagraphForStringFormatArgs } from './PrayersHelper';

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

        this.addOseShalom();

        this.addEnding2();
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
            this.addText(this.T.Kdusha, this.A.KdushaTitle, true);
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
            this.addText(csFormat(this.T.Anenu, this.T.AnenuEnding), this.A.InHazarahTitle);
        }

        this.addText(this.T.SE08);

        this.addBirkatHaShanim();

        this.addText(this.T.SE10);

        this.addStringFormat(this.T.SE11, aseretYameyTshuva ? this.T.SE11Aseret : this.T.SE11Regular, false, aseretYameyTshuva);

        this.addText(this.T.SE12);
        this.addText(this.T.SE13);

        const isAv9th = this.dayInfo.yomTov === JewishCalendar.TISHA_BEAV;
        this.addStringFormat(this.T.SE14, isAv9th ? this.T.Nachem : this.T.SE14B, false, isAv9th);

        this.addText(this.T.SE15);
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
            this.addText(this.T.ModimDeRabanan, this.A.ModimDeRabananTitle, true);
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
            this.addText(this.T.BirkatCohanim, title, true);
        }
    }

    protected addPart19(): void {
        this.addStringFormat(this.T.SE19, this.dayInfo.aseretYameyTshuva ? this.T.SE19AYT : '', this.dayInfo.aseretYameyTshuva);
    }

    private addEnding1(): void {
        this.addText(this.T.Yhiu);
        this.addText(this.T.ElokayNezor);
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
            let holidayText1: string | null = null;
            let holidayText2: string | null = null;

            if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
                holidayText1 = this.T.MussafPesach1;
                holidayText2 = this.T.YaalehVeyavoPesach;
            } else if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || this.dayInfo.yomTov === JewishCalendar.HOSHANA_RABBA) {
                holidayText1 = this.T.MussafSukkot1;
                holidayText2 = this.T.YaalehVeyavoSukkot;
            }

            this.addStringFormat(this.T.MusasfCholHamoed1, holidayText1);
            this.addStringFormat(this.T.MusasfCholHamoed2, holidayText2);
        }
    }

    protected addMussafHolidayPart(): void {
        this.addText(this.T.MusasfCholHamoed3);
        this.addText(this.T.MusasfCholHamoed4);
    }
}

export class ShmoneEsreSfard extends ShmoneEsreBase {
    protected addOpening(): void {
        if (this.prayer === Prayer.Mincha || this.prayer === Prayer.Mussaf) {
            this.addText(this.T.KiShemHashem);
        }

        super.addOpening();
    }

    protected addPart16(): void {
        const env = this.ctx.env;

        if (env.showVeanenu || this.isMinchaInTeanit) {
            this.addText(this.T.SE16);

            if (this.isMinchaInTeanit) {
                this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle);
            }

            if (env.showVeanenu) {
                // Add Va'Anenu:
                this.addText(this.T.VaAnenu, this.A.VeAnenuTitle);
            }

            this.addText(this.T.SE16B);
        } else {
            this.addText(this.T.SE16 + ' ' + this.T.SE16B);
        }
    }

    protected addPart3Musaf(): void {
        // TODO (from C#): In Hoshaana Raba put Kdushat Keter of Shabbat.
        this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true);

        this.addStringFormat(this.T.SE03, this.T.SE03Hael, false, false, this.A.InTfilatYachidTitle);
    }

    protected addMussafHolidayPart(): void {
        let holidayPsukim: string | null = null;
        const jc = this.dayInfo.jewishCalendar;
        const inIsrael = jc.getInIsrael();

        if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            holidayPsukim = this.T.MussafPesachPsukim1;
        } else if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || this.dayInfo.yomTov === JewishCalendar.HOSHANA_RABBA) {
            switch (jc.getJewishDayOfMonth()) {
                case 16:
                    holidayPsukim = this.T.MussafSukkotPsukim1;
                    break;
                case 17:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim2 : this.T.MussafSukkotPsukim1;
                    break;
                case 18:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim3 : this.T.MussafSukkotPsukim2;
                    break;
                case 19:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim4 : this.T.MussafSukkotPsukim3;
                    break;
                case 20:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim5 : this.T.MussafSukkotPsukim4;
                    break;
                case 21:
                    holidayPsukim = inIsrael ? this.T.MussafSukkotPsukim6 : this.T.MussafSukkotPsukim5;
                    break;
                default:
                    break;
            }
        }

        if (holidayPsukim !== null) {
            this.addText(holidayPsukim);
        }

        super.addMussafHolidayPart();
    }
}

export class ShmoneEsreAshkenaz extends ShmoneEsreSfard {
    protected addPart3(): void {
        const aseretYameyTshuva = this.dayInfo.aseretYameyTshuva;

        if (this.prayer !== Prayer.Arvit) {
            this.addStringFormat(this.T.Kdusha, aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael, aseretYameyTshuva, false, this.A.KdushaTitle, true);
            this.addStringFormat(this.T.SE03, aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael, aseretYameyTshuva, false, this.A.InTfilatYachidTitle);
        } else {
            this.addStringFormat(this.T.SE03, aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael, aseretYameyTshuva);
        }
    }

    protected addPart19(): void {
        if (!this.dayInfo.teanit && (this.prayer === Prayer.Mincha || this.prayer === Prayer.Arvit)) {
            this.addParagraph(
                createParagraphForStringFormatArgs(
                    this.ctx.ashkenaz.SE19ShalomRav,
                    this.dayInfo.aseretYameyTshuva ? new RunModel(this.T.SE19AYT, false, true) : null,
                )!,
            );
        } else {
            super.addPart19();
        }
    }
}

export class ShmoneEsreEdotHamizrach extends ShmoneEsreBase {
    protected addPart16(): void {
        if (this.isMinchaInTeanit) {
            this.addText(this.T.SE16);

            this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle);

            this.addText(this.T.SE16B);
        } else {
            this.addText(this.T.SE16 + ' ' + this.T.SE16B);
        }
    }

    get isPart9Bold(): boolean {
        return false;
    }

    protected addEnding2(): void {
        super.addEnding2();

        if (this.prayer === Prayer.Arvit) {
            this.addText(this.ctx.edot.NoTachanunText);
        }
    }

    protected addPart3Musaf(): void {
        // TODO (from C#): In Hoshaana Raba put Kdushat Keter of Shabbat.
        this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true);

        this.addStringFormat(this.T.SE03, this.T.SE03Hael);
    }
}

export class ShmoneEsreBaladi extends ShmoneEsreBase {
    protected addPart3(): void {
        // The Baladi blessing is a format for האל or המלך.
        const aseretYameyTshuva = this.dayInfo.aseretYameyTshuva;
        const word = aseretYameyTshuva ? this.T.SE03Hamelech : this.T.SE03Hael;

        if (this.prayer === Prayer.Arvit) {
            // (Never ran in the Xamarin app, which had no Baladi Arvit.)
            this.addStringFormat(this.T.SE03, word, aseretYameyTshuva);
        } else {
            this.addText(this.T.Kdusha);
            // The blessing inside the individual's instruction, keeping its {0} for the word. (The Xamarin app left the
            // {0} in the text.)
            this.addStringFormat(csFormat(this.A.SingleSaysInstruction_F0, csFormat(this.T.SE03, '{0}')), word, aseretYameyTshuva);
        }

        if (this.dayInfo.aseretYameyTshuva) {
            this.addText(this.ctx.baladi.KdushaAYT);
        }
    }

    protected addBirkatHaShanim(): void {
        if (this.dayInfo.isVetenBracha(this.ctx.env.now)) {
            this.addText(this.T.SE09Summer);
            this.ctx.env.showVeanenu = false;
        } else {
            this.addText(this.T.SE09Winter);
        }
    }

    protected addPart16(): void {
        if (this.isMinchaInTeanit) {
            this.addText(this.T.SE16);

            this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle);

            this.addText(this.T.SE16B);
        } else {
            this.addText(this.T.SE16 + ' ' + this.T.SE16B);
        }
    }

    get isPart9Bold(): boolean {
        return false;
    }

    protected addEnding2(): void {
        super.addEnding2();

        if (this.prayer === Prayer.Arvit) {
            this.addText(this.ctx.edot.NoTachanunText);
        }
    }

    protected addPart3Musaf(): void {
        // TODO (from C#): In Hoshaana Raba put Kdushat Keter of Shabbat.
        this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true);

        this.addStringFormat(this.T.SE03, this.T.SE03Hael);
    }
}
