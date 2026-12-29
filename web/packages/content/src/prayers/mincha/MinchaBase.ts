import { JewishCalendar } from 'kosher-zmanim';
import { DayCritical, NotificationException, Nusach } from '@praypal/contracts';
import { ParagraphModel, SpanModel } from '../models';
import { Parashot } from '../parashot';
import { SpansPrayerBase } from '../PrayerBase';
import { ShmoneEsreBase } from '../shmone-esre';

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
        this.markAroundTorahReading(span);

        span = new SpanModel(this.A.TorahReadingAndHaftarahTitle);
        this.items.push(span);
        this.addTorahReadingText(span);

        // Half Kadish
        span.add(this.H.getHalfKadish(this.dayInfo));

        this.addAfterTorahReading(span);
        this.markAroundTorahReading(span);

        // Torah book replacing:
        span = new SpanModel(this.A.TorahBookReplacingTitle);
        this.items.push(span);
        this.addTorahBookReplacing(span);
        this.markAroundTorahReading(span);
    }

    protected abstract addTorahBookHotzaa(span: SpanModel): void;

    private addTorahReadingText(span: SpanModel): void {
        span.add(this.T.BarchuTorah);
        span.add(this.T.BrachaBeforeTorah);
        span.add(this.T.BrachaAfterTorah);

        this.addTorahVerses(span, new Parashot(this.ctx).getParashaReadingForMincha(this.dayInfo.jewishCalendar));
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
        let showTachanun = this.saysTachanun(true);

        if (this.shouldAddAvinuMalkenu()) {
            this.addAvinuMalkenu();
            showTachanun = !this.isInMourningHouse;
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
