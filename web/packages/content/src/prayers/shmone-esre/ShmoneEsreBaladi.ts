import { JewishCalendar } from 'kosher-zmanim';
import { Prayer } from '@praypal/contracts';
import { csFormat } from '../cs';
import { ParagraphModel, RunModel } from '../models';
import { ShmoneEsreBase } from './ShmoneEsreBase';

/** The third blessing's ending, in the Kdusha, the individual's text and the one of Aseret Yemei Teshuva. */
const BLESSING = /ב[^א-ת ]*ר[^א-ת ]*ו[^א-ת ]*ך[^א-ת ]* א[^א-ת ]*ת[^א-ת ]*ה[^א-ת ]* [^ ]+ [^ ]+ [^ ]+$/;

/** `text` split before its closing blessing. */
function splitBlessing(text: string): readonly [string, string] {
    const index = text.trimEnd().search(BLESSING);
    if (index === -1) {
        throw new Error(`No blessing at the end of: ${text.slice(-60)}`);
    }
    return [text.slice(0, index).trimEnd(), text.slice(index)];
}

export class ShmoneEsreBaladi extends ShmoneEsreBase {
    protected addPart3(): void {
        if (this.prayer !== Prayer.Arvit) {
            // In Aseret Yemei Teshuva the chazan goes on to ובכן too.
            this.addPart('repetition', () => this.addText(this.dayInfo.aseretYameyTshuva ? splitBlessing(this.T.Kdusha)[0] : this.T.Kdusha));
        }

        this.addThirdBlessing(this.prayer !== Prayer.Arvit);
    }

    /** אתה קדוש, which the individual says when there's a Kdusha. */
    private addThirdBlessing(isForIndividual: boolean): void {
        // A format for האל or המלך. (The Xamarin app left the {0} in the individual's text.)
        const text = this.T.SE03;
        const forIndividual = (format: string) => (isForIndividual ? csFormat(this.A.SingleSaysInstruction_F0, format) : format);

        if (!this.dayInfo.aseretYameyTshuva) {
            this.addSilentOnly(() => this.addStringFormat(forIndividual(text), this.T.SE03Hael));
            return;
        }

        // In Aseret Yemei Teshuva ובכן comes before the blessing, which is said once, at its end.
        const [beforeBlessing, blessing] = splitBlessing(text);
        this.addSilentOnly(() => this.addText(forIndividual(beforeBlessing)));
        this.addStringFormat(splitBlessing(this.ctx.baladi.KdushaAYT)[0] + ' ' + blessing, this.T.SE03Hamelech, true);
    }

    protected addPart14(isAv9th: boolean): void {
        // On Tisha B'Av רחם is said in place of תשכון, with its own ending.
        if (isAv9th) {
            this.items.push(new ParagraphModel(null, new RunModel(this.T.Nachem, false, true)));
        } else {
            this.addText(this.T.SE14);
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
        // Said in every Amida of a fast.
        if (this.dayInfo.teanit) {
            this.addText(this.T.SE16);

            this.addSilentOnly(() => this.addText(csFormat(this.T.Anenu, ''), this.A.InTfilatYachidTitle));

            this.addText(this.T.SE16B);
        } else {
            this.addText(this.T.SE16 + ' ' + this.T.SE16B);
        }
    }

    get isPart9Bold(): boolean {
        return false;
    }

    /** Nothing comes after עושה שלום. */
    protected addEnding2(): void {}

    protected addPart3Musaf(): void {
        // TODO (from C#): In Hoshaana Raba put Kdushat Keter of Shabbat.
        this.addPart('repetition', () => this.addText(this.T.KdushatKeter, this.A.KdushaTitle, true));

        this.addThirdBlessing(true);
    }

    protected getMussafHolidayTexts(): readonly [string | null, string | null] {
        return this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH
            ? [this.T.MussafPesach1, this.ctx.nusachText('MussafPesach2')]
            : [this.T.MussafSukkot1, this.ctx.nusachText('MussafSukkot2')];
    }
}
