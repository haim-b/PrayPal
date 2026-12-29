import { JewishCalendar } from 'kosher-zmanim';
import { Nusach, Prayer } from '@praypal/contracts';
import { csFormat, DayOfWeek, NEW_LINE } from '../cs';
import { instruction } from '../instructions';
import { ParagraphModel, SpanModel } from '../models';
import { isDayAfterYomKippur, isMussafDay, isTfillinDay } from '../PrayersHelper';
import { ShmoneEsreBase, ShmoneEsreEdotHamizrach } from '../shmone-esre';
import { HallelMode, ShacharitBase, ShacharitKinnot } from './ShacharitBase';

export class ShacharitEdotHaMizrach extends ShacharitBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    /** Issue #38: some Kinnot as the ark is opened and the Torah taken out, the rest after the reading. */
    protected kinnotSets(): ShacharitKinnot {
        return { beforeTorah: 'EdotMizrachDayArk', afterTorah: 'EdotMizrachDay' };
    }

    protected async createOverride(): Promise<void> {
        const T = this.T;
        const E = this.ctx.edot;
        const A = this.A;
        const H = this.H;
        const P = (n: string) => this.P(n);
        const dayInfo = this.dayInfo;

        this.showPrayerDirection();

        // Sedder Hashkama
        const hashkama = new SpanModel(A.SederHashkamaTitle, E.GiluyDaat, T.ModeAni);

        hashkama.add(new ParagraphModel(instruction(A.MorningNetilatYadayimInstruction + ':') + NEW_LINE + T.NetilatYadayimBlessing));
        hashkama.add(new ParagraphModel(A.AsherYatzarTitle, T.AsherYatzar));
        hashkama.add(new ParagraphModel(T.BirkatNeshama));

        this.items.push(hashkama);

        // Birkot HaShachar
        this.addSpan(
            A.BirkotHashacharTitle,
            dayInfo.yomTov === JewishCalendar.TISHA_BEAV ? E.BirkotHashachar1Av9th : T.BirkotHashachar1,
            T.BirkotHashachar2,
            T.BirkotHashachar3,
            T.BirkotHashachar4,
        );

        // Birkot HaTorah
        this.addSpan(A.BirkotHatorahTitle, T.BirkotHatorah, T.ParashatBirkatCohanim);

        // Patach Elijahu
        this.addSpan(A.PatachEliyahuTitle, E.PatachEliyahu1, E.PatachEliyahu2, E.PatachEliyahu3, E.PatachEliyahu4, E.PatachEliyahu5, E.PatachEliyahu6);

        let talitTfillin: SpanModel;

        // Talit and Tfillin
        if (isTfillinDay(dayInfo)) {
            talitTfillin = new SpanModel(A.TalitAndTfillinTitle);
            talitTfillin.add(new ParagraphModel(A.AtifatTalitTitle, T.AtifatTalit));

            talitTfillin.add(new ParagraphModel(A.HanachatTfillinTitle, T.HanachatTfillin));
            talitTfillin.add(E.HanachatTfillin2);
            await this.addTfillinMirror(talitTfillin);
            talitTfillin.add(T.ParashahAfterTfillin1, T.ParashahAfterTfillin2);
        } else {
            talitTfillin = new SpanModel(A.AtifatTalitTitle, T.AtifatTalit);
        }

        this.addTalitTfillin(talitTfillin);

        // Vatitpallel Channah
        this.addSpan(A.VatitpallelChannahTitle, E.VatitpalelChannah, E.PreShacharit1);
        this.addSpan(A.LeshemYichudTitle, E.PreShacharit2);

        // Parashat HaAkedah
        this.addSpan(
            A.ParashatHaakedahTitle,
            E.PreShacharit3,
            E.ParashatHaakedah,
            E.PreShacharit4,
            E.PreShacharit5,
            E.PreShacharit6,
            E.PreShacharit7,
            E.PreShacharit8,
            E.PreShacharit9,
            E.PreShacharit10,
            E.AnnaBechoach,
            E.PreShacharit11,
        );

        // UNDONE (from C#): Add לכן יהי רצון מלפניך ה אלוקינו...
        // UNDONE (from C#): Add פרק איזהו מקומן

        this.addSpan(A.KtoretHasamimTitle, E.KtoretHasamim1, E.KtoretHasamim2, T.PitumHaktoret1, T.PitumHaktoret2);

        // Braita DeRabbi Ishmael
        const bdi = new SpanModel(A.BrayitaDerabiYishmaelTitle, T.BrayitaDerabiYishmael);
        bdi.addRange(H.getKadishDerabanan(dayInfo));

        this.items.push(bdi);

        // Tfilot HaShachar
        const shachar = new SpanModel(A.TfilotHashacharTitle);
        shachar.add(T.MizmorLifneyHaAron1, T.MizmorLifneyHaAron2, T.MizmorLifneyHaAron3, E.Psalm30Shacharit);

        shachar.add(csFormat(T.ShacharitVerse1, dayInfo.aseretYameyTshuva ? E.ShacharitVerse1AYT : ''), P('Psalm67'));

        this.items.push(shachar);

        // Psukey DeZimra
        this.addSpan(
            A.PsukeyDezimraTitle,
            T.BaruchSheamar,
            P('Psalm100'),
            T.ShacharitVerse2,
            T.Ashrey,
            P('Psalm146'),
            P('Psalm147'),
            P('Psalm148'),
            P('Psalm149'),
            P('Psalm150'),
            P('PsalmEnding'),
            T.ShacharitVerse3,
            T.ShacharitVerse4,
            T.ShacharitVerse5,
        );

        // Shirat Hayam and Yishtabach
        this.addSpan(A.ShiratHayamTitle, T.ShiratHayam);

        const yishtabach = new SpanModel(A.YishtabachTitle, T.Yishtabach);

        if (dayInfo.aseretYameyTshuva) {
            yishtabach.add(P('Psalm130'));
        }

        yishtabach.add(H.getHalfKadish(dayInfo));

        this.items.push(yishtabach);

        // Brachot Shma
        this.addSpan(A.BrachotKriatShmaTitle, T.Barchu, T.BrachotBeforeShmaShacharit1, T.KadoshKadosh, T.BrachotBeforeShmaShacharit2, T.BrachotBeforeShmaShacharit3);

        // Kriat Shma
        this.addSpan(
            A.KriatShmaTitle,
            T.KriatShma1,
            T.KriatShma2,
            T.KriatShma3,
            T.BrachotAfterShmaShacharit1,
            T.BrachotAfterShmaShacharit2,
            T.BrachotAfterShmaShacharit3,
        );

        await this.addEndingFromShmoneEsre();
    }

    /** The part from the Amida to the end, shared with Baladi (identical in both C# classes). */
    protected async addEndingFromShmoneEsre(): Promise<void> {
        const T = this.T;
        const E = this.ctx.edot;
        const A = this.A;
        const H = this.H;
        const P = (n: string) => this.P(n);
        const dayInfo = this.dayInfo;

        // Shmone Esre
        let lastSpan = await this.addShmoneEsre(Prayer.Shacharit);

        // תחנון
        lastSpan = this.addTachanun() ?? lastSpan;

        // הלל
        lastSpan = this.addHallel() ?? lastSpan;

        const hasMussaf = isMussafDay(dayInfo);

        if (!hasMussaf) {
            lastSpan.add(H.getHalfKadish(dayInfo));
        } else {
            this.addFullKadish();
        }

        // קינות
        const kinnot = this.kinnotSets();
        this.addKinnot(kinnot.beforeTorah);

        // קריאת התורה
        const torahReadingAdded = this.addTorahReading();

        this.addKinnot(kinnot.afterTorah);

        // אשרי
        this.addSpan(A.AshreyTitle, E.YehiChasdecha, T.Ashrey);

        // למנצח, ובא לציון
        const kdushaDesidra = new SpanModel(A.KdushaDesidraTitle);

        if (this.saysTachanun()) {
            kdushaDesidra.add(P('Psalm20'));
        }

        // In a mourner's house it starts from ואתה קדוש, as the text instructs.
        if (dayInfo.yomTov !== JewishCalendar.TISHA_BEAV && !this.isInMourningHouse) {
            kdushaDesidra.add(T.UvaLetzion);
        }

        kdushaDesidra.add(T.VeataKadosh1, T.VeataKadosh2);

        if (hasMussaf) {
            kdushaDesidra.add(E.PreVerseOfDay2);
        }

        this.items.push(kdushaDesidra);

        // (שיר של יום (ביום של מוסף
        if (hasMussaf) {
            this.addDayVerse();
        }

        // קדיש שלם
        if (!hasMussaf) {
            this.addFullKadish();
        }

        if (torahReadingAdded) {
            lastSpan = this.endTorahReading();

            if (hasMussaf) {
                lastSpan.add(H.getHalfKadish(dayInfo));

                await this.addShmoneEsre(Prayer.Mussaf);

                this.addFullKadish();

                this.addSpan(A.BarchiNafshiTitle, P('Psalm104'));
            }
        }

        // (שיר של יום (רגיל
        if (!hasMussaf) {
            const verseOfDay = new SpanModel(A.DayVerseTitle);

            if (this.saysTachanun()) {
                verseOfDay.add(E.PreVerseOfDay1);
            }

            verseOfDay.add(E.PreVerseOfDay2);

            this.addDayVerse(verseOfDay);
        }

        // קווה אל ה'
        this.addSpan(A.PrayerEndingTitle, T.KavehElHashem, E.KtoretHasamim2, T.PitumHaktoret1, T.PitumHaktoret2, T.KavehElHashemEnding);

        // קדיש דרבנן
        this.addSpanParagraphs(A.KadishDerabananTitle, H.getKadishDerabanan(dayInfo, false));

        // עלינו לשבח
        const aleinu = new SpanModel(A.AleinuLeshabeachTitle);

        aleinu.add(T.Barchu);

        aleinu.add(T.AleinuLeshabeach);
        this.items.push(aleinu);

        this.addKinnot(kinnot.atEnd);

        this.throwIfNotFullyHandled();
    }

    protected getShmoneEsre(prayer: Prayer): ShmoneEsreBase {
        return new ShmoneEsreEdotHamizrach(this.ctx, prayer);
    }

    protected addTachanun(): SpanModel | null {
        const T = this.T;
        const E = this.ctx.edot;
        const dayInfo = this.dayInfo;
        let showTachanun = false;

        if (dayInfo.aseretYameyTshuva) {
            this.addAvinuMalkenu();
            showTachanun = true;
        }

        // In a mourner's house Avinu Malkenu stays, without the Tachanun after it.
        showTachanun = this.saysTachanun() || (showTachanun && !this.isInMourningHouse);

        if (showTachanun) {
            const tachanun = new SpanModel(this.A.TachanunTitle);

            const isBH = dayInfo.dayOfWeek === DayOfWeek.Monday || dayInfo.dayOfWeek === DayOfWeek.Thursday;

            this.addViduyAnd13Midot(tachanun);

            tachanun.add(new ParagraphModel(this.getNefilatApayimTitle(), this.H.getNefilatApayim(this.getNusach())));

            tachanun.add(T.TachanunEnding);

            if (isBH) {
                tachanun.add(E.TachanunBHsYg, E.TachanunBHS1);
                tachanun.add(E.TachanunBHsYg, E.TachanunBHS2);
                tachanun.add(E.TachanunBHsYg, E.TachanunBHS3);
                tachanun.add(E.TachanunBHS4);
                tachanun.add(T.TachanunBH1, T.TachanunBH2, T.TachanunBH3, T.TachanunBH4, T.TachanunBH5, T.TachanunBH6);
            }

            this.items.push(tachanun);

            return tachanun;
        } else if (this.getHallelMode() === HallelMode.None) {
            const noTachanun = new SpanModel(this.A.AfterHazarahTitle, E.NoTachanunText);
            this.items.push(noTachanun);
            return noTachanun;
        }

        return null;
    }

    protected addAvinuMalkenu(): void {
        this.addSpan(this.A.AvinuMalkenuTitle, this.T.AvinuMalkenu1, this.T.AvinuMalkenu3, this.T.AvinuMalkenu4);
    }

    protected shouldAddHallelBlessing(hallelMode: HallelMode): boolean {
        return hallelMode === HallelMode.Full && this.dayInfo.yomTov !== JewishCalendar.YOM_HAATZMAUT;
    }

    protected addTextAfterNefilatApayim(tachanun: SpanModel): void {
        tachanun.add(this.T.TachanunEnding);
    }

    protected addMondayThursdayText(tachanun: SpanModel): void {
        const T = this.T;
        const E = this.ctx.edot;
        tachanun.add(E.TachanunBHsYg, E.TachanunBHS1);
        tachanun.add(E.TachanunBHsYg, E.TachanunBHS2);
        tachanun.add(E.TachanunBHsYg, E.TachanunBHS3);
        tachanun.add(E.TachanunBHS4);
        tachanun.add(T.TachanunBH1, T.TachanunBH2, T.TachanunBH3, T.TachanunBH4, T.TachanunBH5, T.TachanunBH6);
    }

    protected addPreTorahBookHotzaaNoTachanun(span: SpanModel): void {
        span.add(this.ctx.edot.PreSTNoTachanun);
    }

    protected addTextBeforeTorahReading(span: SpanModel): void {
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }

    protected addTorahReadingEnding(): SpanModel {
        const span = new SpanModel(this.A.TorahBookReplacingTitle, this.T.TorahBookReplacing1);
        this.items.push(span);
        return span;
    }

    protected addDayVerseExtras(dayVerse: SpanModel): void {
        const yomTov = this.dayInfo.yomTov;
        const P = (n: string) => this.P(n);

        if (yomTov === JewishCalendar.FAST_OF_GEDALYAH || yomTov === JewishCalendar.TENTH_OF_TEVES) {
            dayVerse.add(P('Psalm83'));
        } else if (yomTov === JewishCalendar.CHANUKAH) {
            dayVerse.add(P('Psalm30'));
        } else if (yomTov === JewishCalendar.FAST_OF_ESTHER || yomTov === JewishCalendar.PURIM) {
            dayVerse.add(P('Psalm22'));
        } else if (yomTov === JewishCalendar.SEVENTEEN_OF_TAMMUZ) {
            dayVerse.add(P('Psalm79'));
        } else if (isDayAfterYomKippur(this.dayInfo)) {
            dayVerse.add(P('Psalm85'));
        }

        const mourning = new ParagraphModel(this.A.InMourningHouseTitle, P('Psalm49'));
        mourning.isCollapsible = true;
        mourning.isExpanded = this.isInMourningHouse;
        dayVerse.add(mourning);

        dayVerse.addRange(this.H.getKadishYatom(this.dayInfo, true));
    }
}
