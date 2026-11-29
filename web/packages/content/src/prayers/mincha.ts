/** Ports of `Prayers/Mincha/*.cs`. */
import { JewishCalendar } from 'kosher-zmanim';
import { DayCritical, NotificationException, Nusach, Prayer } from '@praypal/contracts';
import { csFormat } from './cs';
import { ParagraphModel, SpanModel } from './models';
import { Parashot } from './parashot';
import { SpansPrayerBase } from './PrayerBase';
import { shouldSayLeDavid } from './PrayersHelper';
import { ShmoneEsreAshkenaz, ShmoneEsreBaladi, ShmoneEsreBase, ShmoneEsreEdotHamizrach, ShmoneEsreSfard } from './shmone-esre';

export abstract class MinchaBase extends SpansPrayerBase {
    static readonly textName = 'Mincha';
    static readonly dayCritical = DayCritical.PrevDay;

    protected getTitle(): string {
        return this.C.MinchaTitle;
    }

    protected async createOverride(): Promise<void> {
        this.showPrayerDirection();
        this.addOpening();
        this.addAshrey();

        if (this.shouldAddTorahReading()) {
            this.addTorahReading();
        }

        await this.addShmoneEsre();

        this.addTachanun();

        this.addFullKadhish();

        this.addAleinuLeshabeach();

        if (this.dayInfo.yomTov === JewishCalendar.TISHA_BEAV) {
            throw new NotificationException(this.A.TishaBeavMessage);
        }
    }

    protected addOpening(): void {}

    private addAshrey(): void {
        const span = new SpanModel(this.getAshreyTitle());
        span.addRange(this.getAshrey());
        span.add(this.H.getHalfKadish(this.dayInfo));
        this.items.push(span);
    }

    protected getAshreyTitle(): string {
        return this.A.AshreyTitle;
    }

    protected *getAshrey(): Iterable<ParagraphModel> {
        yield new ParagraphModel(this.T.Ashrey);
    }

    private shouldAddTorahReading(): boolean {
        const yomTov = this.dayInfo.yomTov;
        return (
            yomTov === JewishCalendar.FAST_OF_GEDALYAH ||
            yomTov === JewishCalendar.FAST_OF_ESTHER ||
            yomTov === JewishCalendar.TENTH_OF_TEVES ||
            yomTov === JewishCalendar.SEVENTEEN_OF_TAMMUZ ||
            yomTov === JewishCalendar.TISHA_BEAV
        );
    }

    private addTorahReading(): void {
        let span = new SpanModel(this.A.TorahBookHotzaaTitle);
        this.items.push(span);
        this.addTorahBookHotzaa(span);

        span = new SpanModel(this.A.TorahReadingAndHaftarahTitle);
        this.items.push(span);
        this.addTorahReadingText(span);

        // Half Kadish
        span.add(this.H.getHalfKadish(this.dayInfo));

        this.addAfterTorahReading(span);

        // Torah book replacing:
        span = new SpanModel(this.A.TorahBookReplacingTitle);
        this.items.push(span);
        this.addTorahBookReplacing(span);
    }

    protected abstract addTorahBookHotzaa(span: SpanModel): void;

    private addTorahReadingText(span: SpanModel): void {
        span.add(this.T.BarchuTorah);
        span.add(this.T.BrachaBeforeTorah);
        span.add(this.T.BrachaAfterTorah);

        span.addRange(new Parashot(this.ctx).getParashaReadingForMincha(this.dayInfo.jewishCalendar));
    }

    protected addAfterTorahReading(_span: SpanModel): void {}

    protected abstract addTorahBookReplacing(span: SpanModel): void;

    private async addShmoneEsre(): Promise<void> {
        const shmoneEsre = this.getShmoneEsre();
        await shmoneEsre.create(this.dayInfo);

        const shmoneEsreSpan = new SpanModel(shmoneEsre.title);

        shmoneEsreSpan.addRange(shmoneEsre.Items);

        this.items.push(shmoneEsreSpan);
    }

    protected abstract getShmoneEsre(): ShmoneEsreBase;

    protected addTachanun(): boolean {
        let showTachanun = this.dayInfo.isTachanunDay(this.getNusach(), true);

        if (this.shouldAddAvinuMalkenu()) {
            this.addAvinuMalkenu();
            showTachanun = true;
        }

        if (showTachanun) {
            const tachanun = new SpanModel(this.A.TachanunTitle);

            this.addViduyAnd13Midot(tachanun);

            tachanun.add(new ParagraphModel(this.getNefilatApayimTitle(), this.H.getNefilatApayim(this.getNusach())));

            tachanun.add(new ParagraphModel(this.T.TachanunEnding));

            this.items.push(tachanun);

            return true;
        }

        return false;
    }

    protected getNefilatApayimTitle(): string | null {
        return null;
    }

    protected shouldAddAvinuMalkenu(): boolean {
        if (this.dayInfo.aseretYameyTshuva) {
            return true;
        }

        if (this.dayInfo.yomTov === JewishCalendar.FAST_OF_ESTHER) {
            // We don't say Avinu Malkenu on Fast of Esther, unless it got earlier to the 11th:
            return this.dayInfo.jewishCalendar.getJewishDayOfMonth() === 11;
        }

        return this.dayInfo.yomTov === JewishCalendar.TENTH_OF_TEVES && (this.getNusach() === Nusach.Sfard || this.getNusach() === Nusach.Ashkenaz);
    }

    protected abstract addAvinuMalkenu(): void;

    protected addViduyAnd13Midot(tachanun: SpanModel): void {
        tachanun.add(this.T.Viduy1);
        tachanun.add(this.T.Viduy2);
        tachanun.add(this.T.PreYgMidot);
        tachanun.add(this.T.YgMidot);
    }

    protected addFullKadhish(): void {
        const fullKadish = new SpanModel(this.A.KadishShalemTitle);
        fullKadish.addRange(this.H.getFullKadish(this.dayInfo));
        this.items.push(fullKadish);
    }

    protected addKadishYatom(): void {
        const kadishYatom = new SpanModel(this.A.KadishYatomTitle);
        kadishYatom.addRange(this.H.getKadishYatom(this.dayInfo, false));
        this.items.push(kadishYatom);
    }

    protected addAleinuLeshabeach(): void {
        const aleinu = new SpanModel(this.A.AleinuLeshabeachTitle);
        aleinu.add(new ParagraphModel(this.T.AleinuLeshabeach));
        this.items.push(aleinu);
    }
}

export class MinchaSfard extends MinchaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard];

    protected addTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.VeyehiBinsoa);
        span.add(this.T.BrichShmeh);
        span.add(this.T.Gadlu);
        span.add(this.T.TorahBookWalking);
    }

    protected addAfterTorahReading(span: SpanModel): void {
        super.addAfterTorahReading(span);

        span.add(new ParagraphModel(this.A.HagbahaVeglilahTitle, this.T.VezotHatorah));
    }

    protected addTorahBookReplacing(span: SpanModel): void {
        span.add(this.T.TorahBookReplacing1, this.P('Psalm24'), this.T.TorahBookReplacing2);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreSfard(this.ctx, Prayer.Mincha);
    }

    protected shouldAddAvinuMalkenu(): boolean {
        return super.shouldAddAvinuMalkenu() || (this.dayInfo.teanit && this.dayInfo.yomTov !== JewishCalendar.TISHA_BEAV && !this.isRealTeanitEsther());
    }

    private isRealTeanitEsther(): boolean {
        const jc = this.dayInfo.jewishCalendar;
        return jc.getJewishDayOfMonth() === 13 && jc.getJewishMonth() === (jc.isJewishLeapYear() ? JewishCalendar.ADAR_II : JewishCalendar.ADAR);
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

    protected addAleinuLeshabeach(): void {
        const lastSpan = this.items[this.items.length - 1];

        // למנצח collapsed
        const psalm67 = this.H.getPsalm(67);
        const p = new ParagraphModel(this.A.InPrayerWithEdotHaMizrach, psalm67.paragraphs[0].content);
        p.subTitle = psalm67.title;
        p.isCollapsible = true;
        lastSpan.add(p);

        super.addAleinuLeshabeach();

        this.addKadishYatom();

        this.addLeDavid();
    }

    protected addLeDavid(): void {
        if (shouldSayLeDavid(this.dayInfo)) {
            const ledavid = this.H.getPsalm(27);
            this.items.push(ledavid);

            this.addKadishYatom();
        }
    }
}

export class MinchaAshkenaz extends MinchaSfard {
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz];

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreAshkenaz(this.ctx, Prayer.Mincha);
    }

    protected addViduyAnd13Midot(_tachanun: SpanModel): void {}

    protected addLeDavid(): void {}
}

export class MinchaEdotHaMizrach extends MinchaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected addOpening(): void {
        const E = this.ctx.edot;
        this.addSpan(this.A.VersesBeforeMinchaTitle, E.LeshemYichudMincha);

        this.items.push(this.H.getPsalm(84));

        this.addSpan(this.A.KtoretHasamimTitle, E.KtoretHasamim1, E.KtoretHasamim2, this.T.PitumHaktoret1, this.T.PitumHaktoret2);
    }

    protected *getAshrey(): Iterable<ParagraphModel> {
        yield new ParagraphModel(this.T.Ashrey);

        yield new ParagraphModel(this.ctx.edot.AfterAshreyOfMincha);
    }

    protected addTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.Gadlu);
        span.add(this.T.TorahBookWalking);
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }

    protected addTorahBookReplacing(span: SpanModel): void {
        span.add(this.T.TorahBookReplacing1);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreEdotHamizrach(this.ctx, Prayer.Mincha);
    }

    protected addAvinuMalkenu(): void {
        this.addSpan(this.A.AvinuMalkenuTitle, this.T.AvinuMalkenu1, this.T.AvinuMalkenu3, this.T.AvinuMalkenu4);
    }

    protected addTachanun(): boolean {
        const tachanunAdded = super.addTachanun();

        if (!tachanunAdded) {
            this.addSpan(this.A.AfterHazarahTitle, this.ctx.edot.NoTachanunText);
        }

        return tachanunAdded;
    }

    protected addAleinuLeshabeach(): void {
        // למנצח
        this.items.push(this.H.getPsalm(67));

        this.addKadishYatom();

        // On Friday. (The C# code checked the device clock's day instead of the prayer's day.)
        if (this.dayInfo.jewishCalendar.getDayOfWeek() === 6) {
            this.items.push(this.H.getPsalm(93));
        }

        if (this.dayInfo.teanit) {
            this.items.push(this.H.getPsalm(102));
        }

        super.addAleinuLeshabeach();
    }
}

export class MinchaBaladi extends MinchaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    protected addOpening(): void {
        const E = this.ctx.edot;
        const B = this.ctx.baladi;

        // Parashat HaAkedah:
        this.addSpan(
            this.A.VersesBeforeMinchaTitle,
            B.PreMincha1,
            E.PreShacharit3,
            E.ParashatHaakedah,
            csFormat(B.PreMincha2, this.dayInfo.isCholHamoed ? '' : B.PreMincha2Reg),
        );

        this.items.push(this.H.getPsalm(84));

        this.addSpan(this.A.KtoretHasamimTitle, E.KtoretHasamim1, B.PreMincha3, E.KtoretHasamim2, this.T.PitumHaktoret1, B.PreMincha4);
    }

    protected getAshreyTitle(): string {
        return this.A.VeHuRachumTitle;
    }

    protected addTorahBookHotzaa(span: SpanModel): void {
        span.add(this.T.Gadlu);
        span.add(this.T.TorahBookWalking);
        span.add(new ParagraphModel(this.A.HagbahaTitle, this.T.VezotHatorah));
    }

    protected addTorahBookReplacing(span: SpanModel): void {
        span.add(this.T.TorahBookReplacing1);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, Prayer.Mincha);
    }

    protected addAvinuMalkenu(): void {
        this.addSpan(this.A.AvinuMalkenuTitle, this.T.AvinuMalkenu1);
    }

    protected addViduyAnd13Midot(_tachanun: SpanModel): void {
        // Baladi doesn't say this
    }

    protected addAleinuLeshabeach(): void {
        const afterMincha = new SpanModel(this.A.VersesAfterMinchaTitle);

        this.items.push(afterMincha);

        afterMincha.add(this.P('Psalm141'), this.P('Psalm142'));

        if (this.dayInfo.teanit) {
            afterMincha.add(this.P('Psalm102'));
        }

        if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_PESACH) {
            this.items.push(this.H.getPsalm(107));
        } else if (this.dayInfo.yomTov === JewishCalendar.CHOL_HAMOED_SUCCOS) {
            this.items.push(this.H.getPsalm(42));
            this.items.push(this.H.getPsalm(43));
        }
    }
}
