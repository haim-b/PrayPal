import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { csFormat, DayOfWeek, NEW_LINE, substring } from '../cs';
import { instruction } from '../instructions';
import { ParagraphModel, SpanModel } from '../models';
import { isMussafDay, isTfillinDay } from '../PrayersHelper';
import { ShmoneEsreBaladi, ShmoneEsreBase } from '../shmone-esre';
import { HALLEL_DOUBLED_VERSES, HallelMode, ShacharitKinnot } from './ShacharitBase';
import { ShacharitEdotHaMizrach } from './ShacharitEdotHaMizrach';

/** "מן המצר", whatever the order of its points. */
const MIN_HAMETZAR = /מ[^א-ת ]*ן ה[^א-ת ]*מ[^א-ת ]*צ[^א-ת ]*ר/;

export class ShacharitBaladi extends ShacharitEdotHaMizrach {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** Issue #38: the Kinnot after the Amida and Kaddish, up to the Torah's taking out; a comfort at the end. */
    protected kinnotSets(): ShacharitKinnot {
        return { beforeTorah: 'BaladiDay', atEnd: 'BaladiDayEnd' };
    }

    protected async createOverride(): Promise<void> {
        const T = this.T;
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
        bh.push(dayInfo.yomTov === JewishCalendar.TISHA_BEAV ? B.BirkotHashachar1Av9th : T.BirkotHashachar1);
        bh.push(T.BirkotHashachar2);

        if (dayInfo.yomTov !== JewishCalendar.TISHA_BEAV) {
            bh.push(B.BirkotHashachar2NotAv9th);
        }

        bh.push(T.BirkotHashachar3);
        bh.push(T.BirkotHashachar4);

        this.addSpan(A.BirkotHashacharTitle, ...bh);

        // Birkot HaTorah
        const birkotHatorah = new SpanModel(A.BirkotHatorahTitle, T.BirkotHatorah, T.ParashatBirkatCohanim);
        birkotHatorah.add(this.getSynagogueVerse(A.EnteringSynagogueInstruction, 8));
        this.items.push(birkotHatorah);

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

        this.addTalitTfillin(talitTfillin);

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
        const shirat = new ParagraphModel(this.ctx.nusachText('ShiratHayamWall'));
        shirat.isTextStretched = true;
        this.addSpanParagraphs(A.ShiratHayamTitle, [shirat, new ParagraphModel(B.VatikachMiryam)]);

        const yishtabach = new SpanModel(A.YishtabachTitle, B.Refaeni, T.Yishtabach);

        yishtabach.add(H.getHalfKadish(dayInfo));

        this.items.push(yishtabach);

        // Brachot Shma
        this.addSpan(
            A.BrachotKriatShmaTitle,
            B.BarchuShacharit,
            T.BrachotBeforeShmaShacharit1,
            T.KadoshKadosh,
            T.BrachotBeforeShmaShacharit2,
            T.BrachotBeforeShmaShacharit3,
        );

        // Kriat Shma
        this.addSpan(A.KriatShmaTitle, T.KriatShma1, T.KriatShma2, T.KriatShma3, T.BrachotAfterShmaShacharit1, T.BrachotAfterShmaShacharit2);

        await this.addEndingFromShmoneEsre();
    }

    /** A verse of Psalm 5, said on entering the synagogue or leaving it. */
    private getSynagogueVerse(when: string, verse: number): ParagraphModel {
        const text = this.H.getPsalmVerses(5, [verse])
            .paragraphs[0].content.map((run) => run.text)
            .join('');
        return new ParagraphModel(instruction(when) + NEW_LINE + text);
    }

    /** The part from the Amida to the end, in the order of the Tiklal. */
    protected async addEndingFromShmoneEsre(): Promise<void> {
        const T = this.T;
        const A = this.A;
        const H = this.H;
        const dayInfo = this.dayInfo;
        const hasMussaf = isMussafDay(dayInfo);
        const kinnot = this.kinnotSets();

        let lastSpan = await this.addShmoneEsre(Prayer.Shacharit);
        lastSpan = this.addTachanun() ?? lastSpan;
        lastSpan = this.addHallel() ?? lastSpan;

        if (hasMussaf) {
            this.addFullKadish();
        } else {
            lastSpan.add(H.getHalfKadish(dayInfo));
        }

        this.addKinnot(kinnot.beforeTorah);

        // The Torah is put back right after the reading.
        if (this.addTorahReading()) {
            this.endTorahReading();
        }

        this.addKinnot(kinnot.afterTorah);

        this.addSpan(A.AshreyTitle, T.Ashrey);

        const kdushaDesidra = new SpanModel(A.KdushaDesidraTitle);

        if (this.saysTachanun()) {
            kdushaDesidra.add(this.P('Psalm20'));
        }

        // In a mourner's house it starts from ואתה קדוש, as the text instructs.
        if (!dayInfo.isTishaBeav && !this.isInMourningHouse) {
            kdushaDesidra.add(T.UvaLetzion);
        }

        kdushaDesidra.add(T.VeataKadosh1, T.VeataKadosh2);
        this.items.push(kdushaDesidra);

        const dayVerse = this.addDayPsalms();

        if (hasMussaf) {
            dayVerse.add(H.getHalfKadish(dayInfo));

            await this.addShmoneEsre(Prayer.Mussaf);
        }

        this.addFullKadish();

        this.addSpan(A.PrayerEndingTitle, this.ctx.baladi.KtoretHasamim2, T.PitumHaktoret1, T.PitumHaktoret2, T.KavehElHashemEnding);

        this.addSpanParagraphs(A.KadishDerabananTitle, [new ParagraphModel(this.ctx.baladi.RabbiHananya), ...H.getKadishDerabanan(dayInfo, false)]);

        const aleinu = new SpanModel(A.AleinuLeshabeachTitle, T.Barchu, T.AleinuLeshabeach, this.ctx.nusachText('AfterAleinu'));
        aleinu.add(this.getSynagogueVerse(A.LeavingSynagogueInstruction, 9));
        this.items.push(aleinu);

        this.addKinnot(kinnot.atEnd);

        this.throwIfNotFullyHandled();
    }

    /** The psalm of the day, those of special days, and what's said after them every day. */
    private addDayPsalms(): SpanModel {
        const dayInfo = this.dayInfo;
        const span = new SpanModel(this.A.DayVerseTitle);

        const ofWeekday: Partial<Record<DayOfWeek, number>> = {
            [DayOfWeek.Sunday]: 24,
            [DayOfWeek.Monday]: 48,
            [DayOfWeek.Tuesday]: 82,
            [DayOfWeek.Wednesday]: 94,
            [DayOfWeek.Thursday]: 81,
            [DayOfWeek.Friday]: 93,
        };
        const psalms = [ofWeekday[dayInfo.dayOfWeek as DayOfWeek]];

        if (dayInfo.jewishCalendar.isRoshChodesh()) {
            psalms.push(98, 99);
        }

        if (dayInfo.jewishCalendar.isChanukah()) {
            psalms.push(30);
        } else if (dayInfo.yomTov === JewishCalendar.FAST_OF_ESTHER) {
            psalms.push(22);
        } else if (dayInfo.teanit || dayInfo.yomTov === JewishCalendar.PURIM) {
            psalms.push(83);
        }

        span.add(...psalms.filter((n) => n !== undefined).map((n) => this.P(`Psalm${n}`)));

        for (const [title, psalm] of [
            [this.A.InMourningHouseTitle, 49],
            [this.A.InGroomHouseTitle, 45],
        ] as const) {
            const paragraph = new ParagraphModel(title, this.P(`Psalm${psalm}`));
            paragraph.isCollapsible = true;
            paragraph.isExpanded = this.isInMourningHouse && psalm === 49;
            span.add(paragraph);
        }

        span.add(this.P('Psalm25'), this.ctx.nusachText('AfterDayVerse'));

        this.items.push(span);
        return span;
    }

    /** The partial Hallel starts Psalm 118 at מן המצר, and leaves out Psalm 117. */
    protected addHallelLastPsalms(hallel: SpanModel, hallelMode: HallelMode): void {
        if (hallelMode === HallelMode.Full) {
            super.addHallelLastPsalms(hallel, hallelMode);
            return;
        }

        const psalm = this.P('Psalm118');
        const start = psalm.search(MIN_HAMETZAR);
        hallel.add(substring(psalm, start, HALLEL_DOUBLED_VERSES - start));
    }

    protected addTorahBookGadlu(_span: SpanModel): void {}

    protected getShmoneEsre(prayer: Prayer): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, prayer);
    }

    protected addTachanun(): SpanModel | null {
        const T = this.T;
        const B = this.ctx.baladi;
        const dayInfo = this.dayInfo;
        const isTachanunDay = dayInfo.isTachanunDay(this.getNusach());
        const showTachanun = this.saysTachanun();

        if (isTachanunDay && !showTachanun && dayInfo.aseretYameyTshuva) {
            // In a mourner's house Avinu Malkenu stays, without the Tachanun it is a part of.
            this.addSpan(this.A.AvinuMalkenuTitle, T.AvinuMalkenu1);
            return this.items[this.items.length - 1];
        }

        if (showTachanun) {
            const tachanun = new SpanModel(this.A.TachanunTitle);

            const isBH = dayInfo.dayOfWeek === DayOfWeek.Monday || dayInfo.dayOfWeek === DayOfWeek.Thursday;

            tachanun.add(new ParagraphModel(this.getNefilatApayimTitle(), this.H.getNefilatApayim(this.getNusach())));

            if (dayInfo.aseretYameyTshuva) {
                tachanun.add(new ParagraphModel(this.A.AvinuMalkenuTitle, T.AvinuMalkenu1));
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
        }

        return null;
    }

    /** Said whenever the Torah is read: one text on days with Tachanun, another on the rest. */
    protected addPreTorahBookVerses(span: SpanModel): void {
        const B = this.ctx.baladi;

        if (this.saysTachanun()) {
            span.add(this.T.PreST);
        } else {
            span.add(csFormat(B.PreSTNoTachanun, isMussafDay(this.dayInfo) ? NEW_LINE + B.PreSTNoTachanunWithMussaf : ''));
        }
    }

    protected addTextBeforeTorahReading(span: SpanModel): void {
        span.add(this.ctx.baladi.BeforeTorahReading);
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }
}
