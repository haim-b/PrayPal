import { Nusach, Prayer } from '@praypal/contracts';
import { NEW_LINE } from '../cs';
import { instruction } from '../instructions';
import { ParagraphModel, RunModel, SpanModel } from '../models';
import { isMussafDay, isTfillinDay } from '../PrayersHelper';
import { ShmoneEsreAshkenaz, ShmoneEsreBase } from '../shmone-esre';
import { HallelMode } from './ShacharitBase';
import { ShacharitSfard } from './ShacharitSfard';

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

        this.addTalitTfillin(talitTfillin);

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
            lastSpan = this.endTorahReading();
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
        mourning.isExpanded = this.isInMourningHouse;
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
