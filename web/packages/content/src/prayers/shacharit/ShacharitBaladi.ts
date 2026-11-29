import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { csFormat, DayOfWeek, NEW_LINE } from '../cs';
import { instruction } from '../instructions';
import { ParagraphModel, SpanModel } from '../models';
import { isTfillinDay } from '../PrayersHelper';
import { ShmoneEsreBaladi, ShmoneEsreBase } from '../shmone-esre';
import { HallelMode, ShacharitKinnot } from './ShacharitBase';
import { ShacharitEdotHaMizrach } from './ShacharitEdotHaMizrach';

export class ShacharitBaladi extends ShacharitEdotHaMizrach {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** Issue #38: the Kinnot after the Amida and Kaddish, up to the Torah's taking out; a comfort at the end. */
    protected kinnotSets(): ShacharitKinnot {
        return { beforeTorah: 'BaladiDay', atEnd: 'BaladiDayEnd' };
    }

    protected async createOverride(): Promise<void> {
        const T = this.T;
        const E = this.ctx.edot;
        const B = this.ctx.baladi;
        const A = this.A;
        const H = this.H;
        const P = (n: string) => this.P(n);
        const dayInfo = this.dayInfo;

        this.showPrayerDirection();

        // Sedder Hashkama
        const hashkama = new SpanModel(A.SederHashkamaTitle, T.ModeAni);

        hashkama.add(new ParagraphModel(instruction(A.MorningNetilatYadayimInstruction + ':') + NEW_LINE + T.NetilatYadayimBlessing));
        hashkama.add(new ParagraphModel(B.AdonHaOlaminMorning));
        hashkama.add(new ParagraphModel(A.AsherYatzarTitle, T.AsherYatzar));
        hashkama.add(new ParagraphModel(T.BirkatNeshama));

        this.items.push(hashkama);

        // Birkot HaShachar
        const bh: string[] = [];
        bh.push(dayInfo.yomTov === JewishCalendar.TISHA_BEAV ? E.BirkotHashachar1Av9th : T.BirkotHashachar1);
        bh.push(T.BirkotHashachar2);

        if (dayInfo.yomTov !== JewishCalendar.TISHA_BEAV) {
            bh.push(B.BirkotHashachar2NotAv9th);
        }

        bh.push(T.BirkotHashachar3);
        bh.push(T.BirkotHashachar4);

        this.addSpan(A.BirkotHashacharTitle, ...bh);

        // Birkot HaTorah
        this.addSpan(A.BirkotHatorahTitle, T.BirkotHatorah, T.ParashatBirkatCohanim);

        // Talit and Tfillin. (The C# code built this section but never added it to the document.)
        let talitTfillin: SpanModel;

        if (isTfillinDay(dayInfo)) {
            talitTfillin = new SpanModel(A.TalitAndTfillinTitle);
            talitTfillin.add(new ParagraphModel(A.AtifatTalitTitle, T.AtifatTalit));

            talitTfillin.add(new ParagraphModel(A.HanachatTfillinTitle, T.HanachatTfillin));
            await this.addTfillinMirror(talitTfillin);
        } else {
            talitTfillin = new SpanModel(A.AtifatTalitTitle, T.AtifatTalit);
        }

        this.items.push(talitTfillin);

        const haMehulal = new SpanModel(A.PsukeyDezimraTitle);

        if (dayInfo.aseretYameyTshuva) {
            haMehulal.add(new ParagraphModel(A.InAseretYameyTshuvaTitle, B.ShofetKolHaAretz));
        }

        // Psukey DeZimra
        haMehulal.add(
            T.BaruchSheamar,
            P('Psalm100'),
            T.ShacharitVerse2,
            T.Ashrey,
            P('Psalm146'),
            P('Psalm147'),
            P('Psalm148'),
            P('Psalm149'),
            P('Psalm150'),
            B.PsalmsEnding,
            T.ShacharitVerse3,
            T.ShacharitVerse5,
        );

        this.items.push(haMehulal);

        // Shirat Hayam and Yishtabach
        const shirat = new ParagraphModel(B.ShiratHayamHtml);
        shirat.isTextStretched = true;
        this.addSpanParagraphs(A.ShiratHayamTitle, [shirat, new ParagraphModel(B.VatikachMiryam)]);

        const yishtabach = new SpanModel(A.YishtabachTitle, B.Refaeni, T.Yishtabach);

        yishtabach.add(H.getHalfKadish(dayInfo));

        this.items.push(yishtabach);

        // Brachot Shma
        this.addSpan(A.BrachotKriatShmaTitle, B.BarchuShacharit, T.BrachotBeforeShmaShacharit1, T.KadoshKadosh, T.BrachotBeforeShmaShacharit2, T.BrachotBeforeShmaShacharit3);

        // Kriat Shma
        this.addSpan(A.KriatShmaTitle, T.KriatShma1, T.KriatShma2, T.KriatShma3, T.BrachotAfterShmaShacharit1, T.BrachotAfterShmaShacharit2);

        await this.addEndingFromShmoneEsre();
    }

    protected addTorahBookGadlu(_span: SpanModel): void {}

    protected getShmoneEsre(prayer: Prayer): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, prayer);
    }

    protected addTachanun(): SpanModel | null {
        const T = this.T;
        const B = this.ctx.baladi;
        const dayInfo = this.dayInfo;
        const showTachanun = dayInfo.isTachanunDay(this.getNusach());

        if (showTachanun) {
            const tachanun = new SpanModel(this.A.TachanunTitle);

            const isBH = dayInfo.dayOfWeek === DayOfWeek.Monday || dayInfo.dayOfWeek === DayOfWeek.Thursday;

            tachanun.add(new ParagraphModel(this.getNefilatApayimTitle(), this.H.getNefilatApayim(this.getNusach())));

            if (dayInfo.aseretYameyTshuva) {
                this.addAvinuMalkenu();
            }

            if (isBH) {
                tachanun.add(
                    T.TachanunBH1,
                    T.TachanunBH2,
                    T.TachanunBH3,
                    dayInfo.dayOfWeek === DayOfWeek.Monday ? B.TachanunBHMon : B.TachanunBHThu,
                    T.TachanunBH4,
                );
            }

            tachanun.add(T.TachanunEnding);

            this.items.push(tachanun);

            return tachanun;
        } else if (this.getHallelMode() === HallelMode.None) {
            const noTachanun = new SpanModel(this.A.AfterHazarahTitle, this.ctx.edot.NoTachanunText);
            this.items.push(noTachanun);
            return noTachanun;
        }

        return null;
    }

    protected addAvinuMalkenu(): void {
        this.addSpan(this.A.AvinuMalkenuTitle, this.T.AvinuMalkenu1);
    }

    protected addPreTorahBookHotzaaNoTachanun(span: SpanModel): void {
        const isRochChodeshOrCholHaMoed = this.dayInfo.yomTov === JewishCalendar.ROSH_CHODESH || this.dayInfo.isCholHamoed;
        span.add(csFormat(this.ctx.edot.PreSTNoTachanun, isRochChodeshOrCholHaMoed ? NEW_LINE + this.ctx.baladi.PreSTNoTachanunWithMussaf : ''));
    }

    protected addTextBeforeTorahReading(span: SpanModel): void {
        span.add(this.ctx.baladi.BeforeTorahReading);
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }
}
