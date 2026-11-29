/** Ports of `Prayers/Shacharit/*.cs`. */
import { JewishCalendar } from 'kosher-zmanim';
import { NotificationException, Nusach, Prayer } from '@praypal/contracts';
import { cloneCalendar, legacyIsCholHamoed, legacyIsErevYomTov, legacyYomTovIndex } from '../day/calendar';
import { getMoedTitleKey } from '../day/day-rules';
import { csFormat, DayOfWeek, NEW_LINE, substring } from './cs';
import type { ContentContext } from './context';
import { instruction } from './instructions';
import { ParagraphModel, RunModel, SpanModel, SpecialControlModel, sectionedSpan } from './models';
import { Parashot } from './parashot';
import { SpansPrayerBase } from './PrayerBase';
import { isDayAfterYomKippur, isMussafDay, isTfillinDay, shouldSayLeDavid } from './PrayersHelper';
import { ShmoneEsreAshkenaz, ShmoneEsreBaladi, ShmoneEsreBase, ShmoneEsreEdotHamizrach, ShmoneEsreSfard } from './shmone-esre';

export enum HallelMode {
    None,
    Partial,
    Full,
}

/** `"שים לב שהיום " + HebDateHelper.GetMoedTitle(jc, true) + ...`. */
export function notFullyHandledMessage(ctx: ContentContext, jc: JewishCalendar): string {
    const key = getMoedTitleKey(jc, true);
    const moedTitle = key ? ((ctx.common as Record<string, string>)[key] ?? '') : '';
    return 'שים לב שהיום ' + moedTitle + ', וייתכן שיש שינויים בתפילה שלא יוצגו.';
}

/** Where in Shacharit a nusach's sets of Kinnot are said, by their keys in the Kinnot texts. */
export interface ShacharitKinnot {
    /** Before the Torah is taken out (as the ark is opened, or right after the Amida). */
    readonly beforeTorah?: string;
    readonly afterTorah?: string;
    /** After Aleinu. */
    readonly atEnd?: string;
}

/** The key of a fast's Slichot in the Slichot texts. Tzom Gedaliah has none yet. */
export function slichotFast(yomTov: number): string | undefined {
    switch (yomTov) {
        case JewishCalendar.TENTH_OF_TEVES:
            return 'Tevet10';
        case JewishCalendar.FAST_OF_ESTHER:
            return 'Esther';
        case JewishCalendar.SEVENTEEN_OF_TAMMUZ:
            return 'Tammuz17';
        default:
            return undefined;
    }
}

export abstract class ShacharitBase extends SpansPrayerBase {
    static readonly textName = 'Shacharit';

    protected async createOverride(): Promise<void> {
        const T = this.T;
        const A = this.A;
        const H = this.H;
        const dayInfo = this.dayInfo;

        this.showPrayerDirection();

        // Sedder Hashkama
        const hashkama = new SpanModel(A.SederHashkamaTitle);
        hashkama.add(T.ModeAni);

        hashkama.add(new ParagraphModel(null, new RunModel(instruction(A.MorningNetilatYadayimInstruction + ':') + NEW_LINE), new RunModel(T.NetilatYadayimBlessing)));
        hashkama.add(new ParagraphModel(A.AsherYatzarTitle, T.AsherYatzar));
        hashkama.add(T.BirkatNeshama);

        this.items.push(hashkama);

        // Birkot HaTorah
        this.addSpan(A.BirkotHatorahTitle, T.BirkotHatorah, T.ParashatBirkatCohanim);

        let talitTfillin: SpanModel;

        // Talit and Tfillin
        if (isTfillinDay(dayInfo)) {
            talitTfillin = new SpanModel(A.TalitAndTfillinTitle);
            talitTfillin.add(new ParagraphModel(A.AtifatTalitTitle, T.AtifatTalit));

            talitTfillin.add(new ParagraphModel(A.HanachatTfillinTitle, T.HanachatTfillin));

            await this.addTfillinMirror(talitTfillin);

            talitTfillin.add(T.ParashahAfterTfillin1, T.ParashahAfterTfillin2);
        } else {
            talitTfillin = new SpanModel(A.AtifatTalitTitle, T.AtifatTalit);
        }

        this.items.push(talitTfillin);

        // Bikot HaShachar
        const birkotHaShachar = new SpanModel(A.BirkotHashacharTitle);
        birkotHaShachar.add(T.BirkotHashachar1, T.BirkotHashachar2, T.BirkotHashachar3, T.BirkotHashachar4);

        this.items.push(birkotHaShachar);

        // ברייתא דרבי ישמעאל
        this.addSpan(A.BrayitaDerabiYishmaelTitle, T.BrayitaDerabiYishmael);
        this.addSpanParagraphs(A.KadishDerabananTitle, H.getKadishDerabanan(dayInfo, false));

        // תפילות השחר
        this.addSpan(A.TfilotHashacharTitle, T.MizmorLifneyHaAron1, T.MizmorLifneyHaAron2, T.MizmorLifneyHaAron3, this.P('Psalm30'), T.ShacharitVerse1, this.P('Psalm67'));

        // פסוקי דזמרה
        const psukeyDezimra = new SpanModel(A.PsukeyDezimraTitle);

        // ברוך שאמר
        psukeyDezimra.add(T.BaruchSheamar);

        if (this.shouldSayMizmorLetoda()) {
            psukeyDezimra.add(this.P('Psalm100'));
        }

        psukeyDezimra.add(
            T.ShacharitVerse2,
            T.Ashrey,
            this.P('Psalm146'),
            this.P('Psalm147'),
            this.P('Psalm148'),
            this.P('Psalm149'),
            this.P('Psalm150'),
            this.P('PsalmEnding'),
            T.ShacharitVerse3,
            T.ShacharitVerse4,
            T.ShacharitVerse5,
        );

        this.items.push(psukeyDezimra);

        // שירת הים וישתבח
        this.addSpan(A.ShiratHayamTitle, T.ShiratHayam);

        const yistabach = new SpanModel(A.YishtabachTitle, T.Yishtabach);

        if (dayInfo.aseretYameyTshuva) {
            yistabach.add(new ParagraphModel(this.P('Psalm130')));
        }

        yistabach.add(H.getHalfKadish(dayInfo));

        this.items.push(yistabach);

        // ברכות קריאת שמע
        const shmaBlessings = new SpanModel(A.BrachotKriatShmaTitle);
        shmaBlessings.add(T.Barchu, T.BrachotBeforeShmaShacharit1, T.KadoshKadosh, T.BrachotBeforeShmaShacharit2, T.BrachotBeforeShmaShacharit3);

        this.items.push(shmaBlessings);

        // קריאת שמע
        const shma = new SpanModel(A.KriatShmaTitle);
        shma.add(T.KriatShma1, T.KriatShma2, T.KriatShma3);

        shma.add(T.BrachotAfterShmaShacharit1, T.BrachotAfterShmaShacharit2, T.BrachotAfterShmaShacharit3);

        this.items.push(shma);

        // שמונה עשרה
        let lastSpan = await this.addShmoneEsre(Prayer.Shacharit);

        // תחנון
        lastSpan = this.addTachanun() ?? lastSpan;

        // הלל
        lastSpan = this.addHallel() ?? lastSpan;

        // הושענות
        lastSpan = this.addHoshaanot() ?? lastSpan;

        const hasMusaf = isMussafDay(dayInfo);

        if (!hasMusaf) {
            lastSpan.add(H.getHalfKadish(dayInfo));
        } else {
            this.addFullKadish();
            this.addDayVerse();
        }

        dayInfo.isTachanunDay(this.getNusach());

        // קריאת התורה
        const torahReadingAdded = this.addTorahReading();

        // קינות
        this.addKinnot(this.kinnotSets().afterTorah);

        // אשרי
        this.addSpan(A.AshreyTitle, T.Ashrey);

        // למנצח, ובא לציון
        const kdushaDesidra = new SpanModel(A.KdushaDesidraTitle);

        if (!hasMusaf && this.shouldSayLamnatzeach()) {
            kdushaDesidra.add(this.P('Psalm20'));
        }

        kdushaDesidra.add(T.UvaLetzion, T.VeataKadosh1, T.VeataKadosh2);

        this.items.push(kdushaDesidra);

        // קדיש שלם
        if (!hasMusaf) {
            this.addFullKadish();
        }

        if (torahReadingAdded) {
            lastSpan = this.addTorahReadingEnding();
        }

        if (hasMusaf) {
            lastSpan.add(H.getHalfKadish(dayInfo));

            await this.addShmoneEsre(Prayer.Mussaf);

            this.addFullKadish();
        }

        // שיר של יום
        if (!hasMusaf) {
            this.addDayVerse();
        }

        // קווה אל ה'
        this.addSpan(A.PrayerEndingTitle, T.KavehElHashem, T.PitumHaktoret1, T.PitumHaktoret2, T.KavehElHashemEnding);

        // קדיש דרבנן
        this.addSpanParagraphs(A.KadishDerabananTitle, H.getKadishDerabanan(dayInfo, false));

        // עלינו לשבח
        this.addAleinuLeshabeach();

        // קדיש יתום
        this.addKadishYatom();

        if (dayInfo.yomTov !== JewishCalendar.CHOL_HAMOED_SUCCOS && dayInfo.yomTov !== JewishCalendar.HOSHANA_RABBA) {
            // We say LeDavid after verse of day on Chol Hamoed Succot.
            this.addLeDavid();
        }

        this.throwIfNotFullyHandled();
    }

    protected throwIfNotFullyHandled(): void {
        if (this.dayInfo.yomTov === JewishCalendar.TISHA_BEAV) {
            throw new NotificationException(this.A.TishaBeavMessage);
        } else if (!this.isPrayerFullyHandled()) {
            throw new NotificationException(notFullyHandledMessage(this.ctx, this.dayInfo.jewishCalendar));
        }
    }

    protected isPrayerFullyHandled(): boolean {
        const dayInfo = this.dayInfo;
        return (
            dayInfo.yomTov === -1 ||
            legacyIsCholHamoed(dayInfo.jewishCalendar) ||
            dayInfo.yomTov === JewishCalendar.YOM_HAZIKARON ||
            dayInfo.jewishCalendar.isChanukah()
        );
    }

    protected async addTfillinMirror(talitTfillin: SpanModel): Promise<void> {
        if (await this.ctx.env.requestCamera()) {
            const mirror = new SpecialControlModel('tefillin-mirror');
            mirror.title = this.A.HeadTfillinMirrorTitle;
            talitTfillin.add(mirror);
        }
    }

    protected shouldSayMizmorLetoda(): boolean {
        const jc = this.dayInfo.jewishCalendar;

        if (jc.getJewishMonth() === JewishCalendar.TISHREI && jc.getGregorianDayOfMonth() === 9) {
            // Erev Kippur (as written in C#: it compares the Gregorian day of the month)
            return false;
        }

        if (jc.getJewishMonth() === JewishCalendar.NISSAN && jc.getJewishDayOfMonth() >= 14 && jc.getJewishDayOfMonth() <= 20) {
            return false;
        }

        return true;
    }

    protected async addShmoneEsre(prayer: Prayer): Promise<SpanModel> {
        const shmoneEsre = this.getShmoneEsre(prayer);
        await shmoneEsre.create(this.dayInfo);

        const shmoneEsreSpan = new SpanModel(shmoneEsre.title);

        shmoneEsreSpan.addRange(shmoneEsre.Items);

        this.items.push(shmoneEsreSpan);

        return shmoneEsreSpan;
    }

    protected abstract getShmoneEsre(prayer: Prayer): ShmoneEsreBase;

    protected addTachanun(): SpanModel | null {
        let showTachanun = false;

        // On a fast, Slichot come after the Amida, before Avinu Malkenu and Tachanun.
        if (this.shouldShowSlichot()) {
            this.addSlichot();
        }

        if (this.shouldAddAvinuMalkenu()) {
            this.addAvinuMalkenu();
            showTachanun = true;
        }

        showTachanun = this.dayInfo.isTachanunDay(this.getNusach()) || showTachanun;

        if (showTachanun) {
            const tachanun = new SpanModel(this.A.TachanunTitle);

            this.addViduyAnd13Midot(tachanun);

            tachanun.add(new ParagraphModel(this.getNefilatApayimTitle(), this.H.getNefilatApayim(this.getNusach())));

            this.addTextAfterNefilatApayim(tachanun);

            if (this.isMondayOrThursday()) {
                this.addMondayThursdayText(tachanun);
            }

            this.addTachanunEnding(tachanun);

            this.items.push(tachanun);

            return tachanun;
        }

        return null;
    }

    protected addTachanunEnding(_tachanun: SpanModel): void {}

    protected abstract addMondayThursdayText(tachanun: SpanModel): void;

    protected addTextAfterNefilatApayim(_tachanun: SpanModel): void {}

    protected addViduyAnd13Midot(tachanun: SpanModel): void {
        if (this.shouldShowSlichot()) {
            // The Slichot have their own Viduy and 13 Midot.
            return;
        }

        tachanun.add(new ParagraphModel(this.T.Viduy1));
        tachanun.add(new ParagraphModel(this.T.Viduy2));
        tachanun.add(new ParagraphModel(this.T.PreYgMidot));
        tachanun.add(new ParagraphModel(this.T.YgMidot));
    }

    protected getNefilatApayimTitle(): string | null {
        return null;
    }

    protected isMondayOrThursday(): boolean {
        return this.dayInfo.dayOfWeek === DayOfWeek.Monday || this.dayInfo.dayOfWeek === DayOfWeek.Thursday;
    }

    protected shouldAddAvinuMalkenu(): boolean {
        return this.dayInfo.aseretYameyTshuva;
    }

    protected abstract addAvinuMalkenu(): void;

    protected addHallel(): SpanModel | null {
        const hallelMode = this.getHallelMode();

        if (hallelMode === HallelMode.None) {
            return null;
        }

        const P = (n: string) => this.P(n);
        const hallel = new SpanModel(this.A.HallelTitle);

        if (this.shouldAddHallelBlessing(hallelMode)) {
            hallel.add(this.T.HallelBlessing);
        }

        hallel.add(P('Psalm113'));
        hallel.add(P('Psalm114'));

        if (hallelMode === HallelMode.Full) {
            hallel.add(substring(P('Psalm115'), 0, 656));
        }

        hallel.add(substring(P('Psalm115'), 657));

        if (hallelMode === HallelMode.Full) {
            hallel.add(substring(P('Psalm116'), 0, 621));
        }

        hallel.add(substring(P('Psalm116'), 622));

        hallel.add(P('Psalm117'));

        hallel.add(substring(P('Psalm118'), 0, 1032));

        hallel.add(this.T.HallelEnding1, this.T.HallelEnding2, this.T.HallelEnding3);

        if (this.shouldAddHallelEnding(hallelMode)) {
            hallel.add(this.T.HallelEnding4);
        }

        this.items.push(hallel);

        return hallel;
    }

    protected getHallelMode(): HallelMode {
        const yomTov = this.dayInfo.yomTov;
        let hallelMode = HallelMode.None;

        if (
            yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS ||
            yomTov === JewishCalendar.HOSHANA_RABBA ||
            yomTov === JewishCalendar.CHANUKAH ||
            yomTov === JewishCalendar.YOM_HAATZMAUT ||
            yomTov === JewishCalendar.YOM_YERUSHALAYIM
        ) {
            hallelMode = HallelMode.Full;
        } else if (this.dayInfo.jewishCalendar.isRoshChodesh() || yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            hallelMode = HallelMode.Partial;
        }

        return hallelMode;
    }

    private getHoshaanotTable(): Map<number, Map<DayOfWeek, string>> {
        const T = this.T;
        return new Map<number, Map<DayOfWeek, string>>([
            [
                2,
                new Map<DayOfWeek, string>([
                    [DayOfWeek.Tuesday, T.Hoshana2],
                    [DayOfWeek.Wednesday, T.Hoshana2],
                    [DayOfWeek.Friday, T.Hoshana2],
                    [DayOfWeek.Sunday, T.Hoshana1],
                ]),
            ],
            [
                3,
                new Map<DayOfWeek, string>([
                    [DayOfWeek.Wednesday, T.Hoshana3],
                    [DayOfWeek.Thursday, T.Hoshana3],
                    // Saturday
                    [DayOfWeek.Monday, T.Hoshana5],
                ]),
            ],
            [
                4,
                new Map<DayOfWeek, string>([
                    [DayOfWeek.Thursday, T.Hoshana4],
                    [DayOfWeek.Friday, T.Hoshana5],
                    [DayOfWeek.Sunday, T.Hoshana3],
                    [DayOfWeek.Tuesday, T.Hoshana2],
                ]),
            ],
            [
                5,
                new Map<DayOfWeek, string>([
                    [DayOfWeek.Friday, T.Hoshana5],
                    // Saturday
                    [DayOfWeek.Monday, T.Hoshana5],
                    [DayOfWeek.Wednesday, T.Hoshana5],
                ]),
            ],
            [
                6,
                new Map<DayOfWeek, string>([
                    // Saturday
                    [DayOfWeek.Sunday, T.Hoshana6],
                    [DayOfWeek.Tuesday, T.Hoshana6],
                    [DayOfWeek.Thursday, T.Hoshana6],
                ]),
            ],
        ]);
    }

    protected addHoshaanot(): SpanModel | null {
        const yomTov = this.dayInfo.yomTov;
        if (yomTov !== JewishCalendar.SUCCOS && yomTov !== JewishCalendar.CHOL_HAMOED_SUCCOS && yomTov !== JewishCalendar.HOSHANA_RABBA) {
            return null;
        }

        const T = this.T;
        const hoshaanot = new SpanModel(this.A.HoshaanotTitle);

        const dayInCholHamoed = this.dayInfo.jewishCalendar.getJewishDayOfMonth() - 15 + 1;

        if (dayInCholHamoed === 7) {
            // As in C#: Hoshana Rabba's Hoshaanot are built but not added to the document.
            // The C# code referred to a missing "Hoshana" text; Hoshana7 was put in its place so it compiles.
            hoshaanot.add(T.HoshanaPrefix, T.Hoshana1, T.Hoshana2, T.Hoshana4, T.Hoshana6, T.Hoshana7, T.Hoshana6, T.AniVahuHoshiaNa);
            return hoshaanot;
        }

        const hoshaanotText = this.getHoshaanotTable().get(dayInCholHamoed)?.get(this.dayInfo.dayOfWeek);

        if (hoshaanotText === undefined) {
            return null;
        }

        if (hoshaanotText) {
            hoshaanot.add(T.HoshanaPrefix, hoshaanotText, T.AniVahuHoshiaNa);
            this.items.push(hoshaanot);
        }

        return hoshaanot;
    }

    protected shouldShowSlichot(): boolean {
        return false;
    }

    /** The day's Slichot, one paragraph per paragraph, each section's title on its first one. */
    private addSlichot(): void {
        const fast = slichotFast(this.dayInfo.yomTov);
        const text = fast ? this.ctx.slichotText(fast) : undefined;
        if (!text) {
            return;
        }

        this.items.push(sectionedSpan(this.ctx.slichotTitle, text));
    }

    /** The nusach's sets of Kinnot on Tisha B'Av, by where in Shacharit they're said (issue #38). */
    protected kinnotSets(): ShacharitKinnot {
        return {};
    }

    protected abstract shouldAddHallelBlessing(hallelMode: HallelMode): boolean;

    protected shouldAddHallelEnding(hallelMode: HallelMode): boolean {
        return hallelMode === HallelMode.Full;
    }

    protected getTitle(): string {
        return this.C.Shacharit;
    }

    protected addAleinuLeshabeach(): void {
        this.addSpan(this.A.AleinuLeshabeachTitle, this.T.Barchu, this.T.AleinuLeshabeach);
    }

    protected addFullKadish(): void {
        const fullKadish = new SpanModel(this.A.KadishShalemTitle);
        fullKadish.addRange(this.H.getFullKadish(this.dayInfo));
        this.items.push(fullKadish);
    }

    protected addKadishYatom(): void {
        const kadishYatom = new SpanModel(this.A.KadishYatomTitle);
        kadishYatom.addRange(this.H.getKadishYatom(this.dayInfo));
        this.items.push(kadishYatom);
    }

    protected addTorahReading(): boolean {
        const dayInfo = this.dayInfo;
        const jc = dayInfo.jewishCalendar;
        const yomTov = () => dayInfo.yomTov;

        if (
            !this.isMondayOrThursday() &&
            !dayInfo.teanit &&
            !jc.isRoshChodesh() &&
            yomTov() !== JewishCalendar.CHANUKAH &&
            yomTov() !== JewishCalendar.PURIM &&
            yomTov() !== JewishCalendar.CHOL_HAMOED_SUCCOS &&
            yomTov() !== JewishCalendar.HOSHANA_RABBA &&
            yomTov() !== JewishCalendar.CHOL_HAMOED_PESACH
        ) {
            return false;
        }

        const span = new SpanModel(this.A.TorahBookHotzaaTitle);
        this.items.push(span);

        if (this.isMondayOrThursday()) {
            const isInIsrael = jc.getInIsrael();

            try {
                jc.setInIsrael(false);

                if (
                    !jc.isRoshChodesh() &&
                    yomTov() !== JewishCalendar.SUCCOS &&
                    yomTov() !== JewishCalendar.CHOL_HAMOED_SUCCOS &&
                    yomTov() !== JewishCalendar.HOSHANA_RABBA &&
                    yomTov() !== JewishCalendar.PESACH &&
                    yomTov() !== JewishCalendar.CHOL_HAMOED_PESACH &&
                    yomTov() !== JewishCalendar.CHANUKAH &&
                    yomTov() !== JewishCalendar.PURIM &&
                    yomTov() !== JewishCalendar.YOM_HAATZMAUT &&
                    yomTov() !== JewishCalendar.YOM_YERUSHALAYIM &&
                    yomTov() !== JewishCalendar.TISHA_BEAV &&
                    yomTov() !== JewishCalendar.TU_BEAV &&
                    // In the diaspora scheme, Isru Chag in Israel is the last day of the holiday:
                    yomTov() !== JewishCalendar.SHAVUOS &&
                    yomTov() !== JewishCalendar.SHEMINI_ATZERES &&
                    yomTov() !== JewishCalendar.SIMCHAS_TORAH &&
                    !legacyIsErevYomTov(jc)
                ) {
                    this.addPreTorahBookHotzaa(span);
                } else {
                    this.addPreTorahBookHotzaaNoTachanun(span);
                }
            } finally {
                jc.setInIsrael(isInIsrael);
            }
        }

        this.addAronKodeshOpeningText(span);

        this.addTorahBookGadlu(span);

        span.add(this.T.TorahBookWalking);

        this.addTextBeforeTorahReading(span);

        span.add(this.T.BarchuTorah);
        span.add(this.T.BrachaBeforeTorah);
        span.add(this.T.BrachaAfterTorah);

        this.addTorahReadingText(span);

        // חצי קדיש
        span.add(this.H.getHalfKadish(dayInfo));

        this.addTextAfterTorahReading(span);

        return true;
    }

    protected addTorahBookGadlu(span: SpanModel): void {
        span.add(this.T.Gadlu);
    }

    protected addPreTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.PreST);
    }

    protected addPreTorahBookHotzaaNoTachanun(_span: SpanModel): void {}

    protected addAronKodeshOpeningText(_span: SpanModel): void {}

    protected addTextBeforeTorahReading(_span: SpanModel): void {}

    protected addTorahReadingText(span: SpanModel): void {
        try {
            const ps = new Parashot(this.ctx).getParashaReadingForShacharit(this.dayInfo.jewishCalendar);

            span.addRange(ps);
        } catch (ex) {
            this.ctx.env.logger.error(
                `Failed to create Torah reading. Date: ${this.dayInfo.jewishCalendar.toString()}, Prayer: ${this.constructor.name}.`,
                ex instanceof Error ? ex : undefined,
            );
        }
    }

    protected addTextAfterTorahReading(_span: SpanModel): void {}

    protected abstract addTorahReadingEnding(): SpanModel;

    protected shouldSayLamnatzeach(): boolean {
        if (this.dayInfo.jewishCalendar.isRoshChodesh()) {
            return false;
        }

        const jc = cloneCalendar(this.dayInfo.jewishCalendar);

        // Mark not in Israel to include issru chag (it will be considered as a Yom Tov):
        jc.setInIsrael(false);

        switch (legacyYomTovIndex(jc)) {
            case JewishCalendar.SUCCOS:
            case JewishCalendar.CHOL_HAMOED_SUCCOS:
            case JewishCalendar.HOSHANA_RABBA:
            case JewishCalendar.SIMCHAS_TORAH: // Equals to issru chag
            case JewishCalendar.CHANUKAH:
            case JewishCalendar.TU_BESHVAT:
            case JewishCalendar.PURIM:
            case JewishCalendar.SHUSHAN_PURIM:
            case JewishCalendar.PURIM_KATAN:
            case JewishCalendar.PESACH: // Includes issru chag
            case JewishCalendar.CHOL_HAMOED_PESACH:
            case JewishCalendar.PESACH_SHENI:
            case JewishCalendar.YOM_HAATZMAUT:
            case JewishCalendar.YOM_YERUSHALAYIM:
            case JewishCalendar.TISHA_BEAV:
            case JewishCalendar.TU_BEAV:
                return false;
        }

        if (legacyIsErevYomTov(this.dayInfo.jewishCalendar)) {
            return false;
        }

        return true;
    }

    protected addDayVerse(dayVerse: SpanModel | null = null): void {
        const T = this.T;
        const day = this.dayInfo.dayOfWeek;

        dayVerse = dayVerse ?? new SpanModel(this.A.DayVerseTitle);

        let opening: string;
        let verse: string;

        switch (day) {
            case DayOfWeek.Sunday:
                opening = T.DayVerseDay1;
                verse = this.P('Psalm24');
                break;
            case DayOfWeek.Monday:
                opening = T.DayVerseDay2;
                verse = this.P('Psalm48');
                break;
            case DayOfWeek.Tuesday:
                opening = T.DayVerseDay3;
                verse = this.P('Psalm82');
                break;
            case DayOfWeek.Wednesday:
                opening = T.DayVerseDay4;
                verse = this.P('Psalm94') + ' ' + T.DayVerseWedEnd;
                break;
            case DayOfWeek.Thursday:
                opening = T.DayVerseDay5;
                verse = this.P('Psalm81');
                break;
            case DayOfWeek.Friday:
                opening = T.DayVerseDay6;
                verse = this.P('Psalm93');
                break;
            default:
                return;
        }

        dayVerse.add(csFormat(T.DayVerseOpening_F0, opening), verse);

        this.addDayVerseEnding(dayVerse);

        this.addDayVerseExtras(dayVerse);

        this.items.push(dayVerse);
    }

    protected addDayVerseEnding(span: SpanModel): void {
        span.add(this.T.DayVerseEnd);
    }

    protected addDayVerseExtras(_dayVerse: SpanModel): void {}

    protected addLeDavid(): void {
        if (shouldSayLeDavid(this.dayInfo)) {
            const ledavid = this.H.getPsalm(27);
            this.items.push(ledavid);

            this.addKadishYatom();
        }
    }
}

export class ShacharitSfard extends ShacharitBase {
    /** Slichot on the fasts that have them (issue #39); Ashkenaz too, which Wikisource gives the same text. */
    protected shouldShowSlichot(): boolean {
        const fast = slichotFast(this.dayInfo.yomTov);
        return !!fast && !!this.ctx.slichotText(fast);
    }

    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard];

    /** Issue #38: the Ashkenaz (Polin) Kinnot, which serve Sfard too; Ashkenaz inherits this. */
    protected kinnotSets(): ShacharitKinnot {
        return { afterTorah: 'AshkenazDay' };
    }

    protected getShmoneEsre(prayer: Prayer): ShmoneEsreBase {
        return new ShmoneEsreSfard(this.ctx, prayer);
    }

    protected shouldAddAvinuMalkenu(): boolean {
        if (super.shouldAddAvinuMalkenu()) {
            return true;
        } else if (this.dayInfo.teanit && this.dayInfo.yomTov !== JewishCalendar.TISHA_BEAV) {
            return true;
        }

        return false;
    }

    protected addAvinuMalkenu(): void {
        const T = this.T;
        const avinuMalkenu = new SpanModel(this.A.AvinuMalkenuTitle);

        avinuMalkenu.add(T.AvinuMalkenu1);

        if (this.dayInfo.aseretYameyTshuva) {
            avinuMalkenu.add(T.AvinuMalkenu2AYT);
        } else {
            avinuMalkenu.add(T.AvinuMalkenu2Teanit);
        }

        avinuMalkenu.add(T.AvinuMalkenu3);
        avinuMalkenu.add(T.AvinuMalkenu4);

        this.items.push(avinuMalkenu);
    }

    protected getNefilatApayimTitle(): string | null {
        return this.A.NefilatAppayimTitle;
    }

    protected shouldAddHallelBlessing(_hallelMode: HallelMode): boolean {
        return true;
    }

    protected shouldAddHallelEnding(_hallelMode: HallelMode): boolean {
        return true;
    }

    protected addMondayThursdayText(tachanun: SpanModel): void {
        const T = this.T;
        tachanun.add(T.TachanunBH1, T.TachanunBH2, T.TachanunBH3, T.TachanunBH4, T.TachanunBH5, T.TachanunBH6, T.TachanunBH7, T.TachanunBH8);
    }

    protected addTachanunEnding(tachanun: SpanModel): void {
        tachanun.add(this.T.TachanunEnding);
    }

    protected addAronKodeshOpeningText(span: SpanModel): void {
        span.add(this.T.VeyehiBinsoa);
        span.add(this.T.BrichShmeh);
    }

    protected addTextBeforeTorahReading(span: SpanModel): void {
        span.add(this.T.Vatigaleh);
    }

    protected addTextAfterTorahReading(span: SpanModel): void {
        span.add(new ParagraphModel(this.A.HagbahaVeglilahTitle, this.T.VezotHatorah));

        if (this.dayInfo.isTachanunDay(this.getNusach())) {
            span.add(this.T.YehiRatzonAfterTorah);
        }
    }

    protected addTorahReadingEnding(): SpanModel {
        const span = new SpanModel(this.A.TorahBookReplacingTitle, this.T.TorahBookReplacing1, this.P('Psalm24'), this.T.TorahBookReplacing2);
        this.items.push(span);
        return span;
    }

    protected addDayVerseExtras(dayVerse: SpanModel): void {
        const H = this.H;
        const dayInfo = this.dayInfo;

        if (dayInfo.jewishCalendar.isRoshChodesh()) {
            dayVerse.addRange(H.getKadishYatom(dayInfo, true));
            dayVerse.add(new ParagraphModel(this.A.BarchiNafshiTitle, this.P('Psalm104')));
        }

        dayVerse.addRange(H.getKadishYatom(dayInfo, true));

        const yomTov = dayInfo.yomTov;

        if (yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS || yomTov === JewishCalendar.HOSHANA_RABBA) {
            dayVerse.add(this.P('Psalm27'));
            dayVerse.addRange(H.getKadishYatom(dayInfo, true));
        }

        const mourning = new ParagraphModel(this.A.InMourningHouseTitle, dayInfo.isTachanunDay(Nusach.Sfard) ? this.P('Psalm49') : this.P('Psalm16'));
        mourning.isCollapsible = true;
        dayVerse.add(mourning);
    }
}

export class ShacharitAshkenaz extends ShacharitSfard {
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz];

    protected async createOverride(): Promise<void> {
        const T = this.T;
        const A = this.A;
        const H = this.H;
        const dayInfo = this.dayInfo;

        this.showPrayerDirection();

        // Sedder Hashkama
        const hashkama = new SpanModel(A.SederHashkamaTitle);
        hashkama.add(T.ModeAni);

        hashkama.add(new ParagraphModel(null, new RunModel(instruction(A.MorningNetilatYadayimInstruction + ':') + NEW_LINE), new RunModel(T.NetilatYadayimBlessing)));
        hashkama.add(new ParagraphModel(A.AsherYatzarTitle, T.AsherYatzar));
        hashkama.add(T.BirkatNeshama);

        this.items.push(hashkama);

        // Birkot HaTorah
        this.addSpan(A.BirkotHatorahTitle, T.BirkotHatorah, T.ParashatBirkatCohanim);

        let talitTfillin: SpanModel;

        // Talit and Tfillin
        if (isTfillinDay(dayInfo)) {
            talitTfillin = new SpanModel(A.TalitAndTfillinTitle);
            talitTfillin.add(new ParagraphModel(A.AtifatTalitTitle, T.AtifatTalit));

            talitTfillin.add(new ParagraphModel(A.HanachatTfillinTitle, T.HanachatTfillin));
            await this.addTfillinMirror(talitTfillin);
            talitTfillin.add(T.ParashahAfterTfillin1, T.ParashahAfterTfillin2);
        } else {
            talitTfillin = new SpanModel(A.AtifatTalitTitle, T.AtifatTalit);
        }

        this.items.push(talitTfillin);

        // Bikot HaShachar
        const birkotHaShachar = new SpanModel(A.BirkotHashacharTitle);
        birkotHaShachar.add(T.BirkotHashachar1, T.BirkotHashachar2, T.BirkotHashachar3, T.BirkotHashachar4);

        this.items.push(birkotHaShachar);

        // ברייתא דרבי ישמעאל
        this.addSpan(A.BrayitaDerabiYishmaelTitle, T.BrayitaDerabiYishmael);
        this.addSpanParagraphs(A.KadishDerabananTitle, H.getKadishDerabanan(dayInfo, false));

        // פסוקי דזמרה
        const psukeyDezimra = new SpanModel(A.PsukeyDezimraTitle);
        psukeyDezimra.add(this.P('Psalm30'));

        // קדיש יתום
        psukeyDezimra.addRange(H.getKadishYatom(dayInfo, true));

        // ברוך שאמר
        psukeyDezimra.add(T.BaruchSheamar);

        // הודו
        psukeyDezimra.add(T.MizmorLifneyHaAron1, T.MizmorLifneyHaAron2, T.MizmorLifneyHaAron3);

        if (this.shouldSayMizmorLetoda()) {
            psukeyDezimra.add(this.P('Psalm100'));
        }

        psukeyDezimra.add(
            T.ShacharitVerse2,
            T.Ashrey,
            this.P('Psalm146'),
            this.P('Psalm147'),
            this.P('Psalm148'),
            this.P('Psalm149'),
            this.P('Psalm150'),
            this.P('PsalmEnding'),
            T.ShacharitVerse3,
            T.ShacharitVerse4,
            T.ShacharitVerse5,
        );

        this.items.push(psukeyDezimra);

        // שירת הים וישתבח
        this.addSpan(A.ShiratHayamTitle, T.ShiratHayam);

        const yistabach = new SpanModel(A.YishtabachTitle, T.Yishtabach);

        if (dayInfo.aseretYameyTshuva) {
            yistabach.add(new ParagraphModel(this.P('Psalm130')));
        }

        yistabach.add(H.getHalfKadish(dayInfo));

        this.items.push(yistabach);

        // ברכות קריאת שמע
        const shmaBlessings = new SpanModel(A.BrachotKriatShmaTitle);
        shmaBlessings.add(T.Barchu, T.BrachotBeforeShmaShacharit1, T.KadoshKadosh, T.BrachotBeforeShmaShacharit2, T.BrachotBeforeShmaShacharit3);

        this.items.push(shmaBlessings);

        // קריאת שמע
        const shma = new SpanModel(A.KriatShmaTitle);
        shma.add(T.KriatShma1, T.KriatShma2, T.KriatShma3);

        shma.add(T.BrachotAfterShmaShacharit1, T.BrachotAfterShmaShacharit2, T.BrachotAfterShmaShacharit3);

        this.items.push(shma);

        // שמונה עשרה
        let lastSpan = await this.addShmoneEsre(Prayer.Shacharit);

        // תחנון
        lastSpan = this.addTachanun() ?? lastSpan;

        // הלל
        lastSpan = this.addHallel() ?? lastSpan;

        const hasMusaf = isMussafDay(dayInfo);

        if (!hasMusaf) {
            lastSpan.add(H.getHalfKadish(dayInfo));
        } else {
            this.addFullKadish();
        }

        const isTachanunDay = dayInfo.isTachanunDay(this.getNusach());

        // קריאת התורה
        const torahReadingAdded = this.addTorahReading();

        if (torahReadingAdded) {
            lastSpan = this.addTorahReadingEnding();
        }

        // קינות, once the Torah is back in the ark
        this.addKinnot(this.kinnotSets().afterTorah);

        // אשרי
        this.addSpan(A.AshreyTitle, T.Ashrey);

        // למנצח, ובא לציון
        const kdushaDesidra = new SpanModel(A.KdushaDesidraTitle);

        if (!hasMusaf && this.shouldSayLamnatzeach()) {
            kdushaDesidra.add(this.P('Psalm20'));
        }

        kdushaDesidra.add(T.UvaLetzion, T.VeataKadosh1, T.VeataKadosh2);

        this.items.push(kdushaDesidra);

        // קדיש שלם
        if (!hasMusaf) {
            this.addFullKadish();
        }

        if (hasMusaf) {
            this.addParagraph(H.getHalfKadish(dayInfo));

            await this.addShmoneEsre(Prayer.Mussaf);

            this.addFullKadish();
        }

        // עלינו לשבח
        this.addAleinuLeshabeach();

        // קדיש יתום
        this.addKadishYatom();

        // שיר של יום
        this.addDayVerse();

        // קווה אל ה'
        this.addSpan(A.PrayerEndingTitle, T.KavehElHashem, T.PitumHaktoret1, T.KavehElHashemEnding);

        // קדיש דרבנן
        this.addSpanParagraphs(A.KadishDerabananTitle, H.getKadishDerabanan(dayInfo, false));

        this.addLeDavid();

        lastSpan = this.items[this.items.length - 1];

        const mourning = new ParagraphModel(A.InMourningHouseTitle, isTachanunDay ? this.P('Psalm49') : this.P('Psalm16'));
        mourning.isCollapsible = true;
        lastSpan.add(mourning);

        this.throwIfNotFullyHandled();
    }

    protected getShmoneEsre(prayer: Prayer): ShmoneEsreBase {
        return new ShmoneEsreAshkenaz(this.ctx, prayer);
    }

    protected addAvinuMalkenu(): void {
        const T = this.T;
        const avinuMalkenu = new SpanModel(this.A.AvinuMalkenuTitle);

        avinuMalkenu.add(T.AvinuMalkenu1);

        if (this.dayInfo.aseretYameyTshuva) {
            avinuMalkenu.add(T.AvinuMalkenu2AYT);
        } else {
            avinuMalkenu.add(T.AvinuMalkenu2Teanit);
        }

        avinuMalkenu.add(T.AvinuMalkenu3);
        avinuMalkenu.add(T.AvinuMalkenu4);

        this.items.push(avinuMalkenu);
    }

    protected shouldAddHallelBlessing(_hallelMode: HallelMode): boolean {
        return true;
    }

    protected shouldAddHallelEnding(_hallelMode: HallelMode): boolean {
        return true;
    }

    protected addViduyAnd13Midot(tachanun: SpanModel): void {
        const T = this.T;

        if (this.isMondayOrThursday() && !this.shouldShowSlichot()) {
            // Show viduy and 13 Midot only on Monday and Thursday when there are no Slichot:
            super.addViduyAnd13Midot(tachanun);
        }

        if (this.isMondayOrThursday()) {
            tachanun.add(T.TachanunBH1, T.TachanunBH2, T.TachanunBH3, T.TachanunBH4, T.TachanunBH5, T.TachanunBH6);
        }
    }

    protected addMondayThursdayText(tachanun: SpanModel): void {
        tachanun.add(this.T.TachanunBH7, this.T.TachanunBH8);
    }

    protected addDayVerseEnding(_span: SpanModel): void {}

    protected addDayVerseExtras(dayVerse: SpanModel): void {
        dayVerse.addRange(this.H.getKadishYatom(this.dayInfo, true));
    }

    protected addAleinuLeshabeach(): void {
        this.addSpan(this.A.AleinuLeshabeachTitle, this.T.AleinuLeshabeach);
    }
}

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

        this.items.push(talitTfillin);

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

        if (dayInfo.isTachanunDay(this.getNusach())) {
            kdushaDesidra.add(P('Psalm20'));
        }

        if (dayInfo.yomTov !== JewishCalendar.TISHA_BEAV) {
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
            lastSpan = this.addTorahReadingEnding();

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

            if (dayInfo.isTachanunDay(this.getNusach())) {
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

        showTachanun = dayInfo.isTachanunDay(this.getNusach()) || showTachanun;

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
        dayVerse.add(mourning);

        dayVerse.addRange(this.H.getKadishYatom(this.dayInfo, true));
    }
}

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
