/** Ports of `Prayers/Arvit/*.cs`. */
import { HebrewDateFormatter, JewishCalendar } from 'kosher-zmanim';
import { DayCritical, NotificationException, Nusach, Prayer } from '@praypal/contracts';
import { cloneCalendar, forwardOneDay, legacyYomTovIndex } from '../day/calendar';
import { csFormat } from './cs';
import { ParagraphModel, SpanModel } from './models';
import { SpansPrayerBase } from './PrayerBase';
import { shouldSayLeDavid } from './PrayersHelper';
import { ShmoneEsreAshkenaz, ShmoneEsreBaladi, ShmoneEsreBase, ShmoneEsreEdotHamizrach, ShmoneEsreSfard } from './shmone-esre';
import type { EdotHaMizrachPrayerTextProvider } from './texts/text-providers.generated';

const numberFormatter = new HebrewDateFormatter();
numberFormatter.setUseGershGershayim(false);

/** Where in Arvit a nusach's sets of Kinnot are said, by their keys in the Kinnot texts. */
export interface ArvitKinnot {
    readonly beforeArvit?: string;
    /** Right after the Amida, in place of the Kaddish (the set has its own). */
    readonly afterAmida?: string;
    readonly afterKaddish?: string;
    /** After Aleinu. */
    readonly atEnd?: string;
}

export abstract class ArvitBase extends SpansPrayerBase {
    static readonly textName = 'Arvit';
    static readonly dayCritical = DayCritical.NextDay;

    protected getTitle(): string {
        return this.C.ArvitTitle;
    }

    get isDayCritical(): boolean {
        return true;
    }

    protected async createOverride(): Promise<void> {
        const dayInfo = this.dayInfo;
        const env = this.ctx.env;

        this.showPrayerDirection();

        if (this.isYomHaazmaut()) {
            this.addYomHaazmaut();
        }

        const kinnot = this.kinnotSets();
        this.addKinnot(kinnot.beforeArvit);

        this.addVersesBeforeArvit();

        const shma = new SpanModel(this.A.KriatShmaAndBlessingTitle);
        shma.addRange(this.getShmaAndBlessings().map((p) => new ParagraphModel(p)));

        shma.add(this.H.getHalfKadish(dayInfo));

        this.items.push(shma);

        await this.addShmoneEsre();

        if (this.shouldShowVeyehiNoam()) {
            const motzaeyShabbat = new SpanModel(this.A.ForMotzashTitle);
            motzaeyShabbat.add(this.H.getHalfKadish(dayInfo));
            motzaeyShabbat.add(this.T.VeyehiNoam, this.T.VeataKadosh1, this.T.VeataKadosh2);

            this.items.push(motzaeyShabbat);
        }

        // קינות, after Eicha. Those said right after the Amida end with their own Kaddish, in place of this one.
        if (!this.addKinnot(kinnot.afterAmida)) {
            this.addSpanParagraphs(this.A.KadishShalemTitle, this.H.getFullKadish(dayInfo));
        }

        this.addKinnot(kinnot.afterKaddish);

        this.addPsalm121();

        this.addEnding();

        this.addKinnot(kinnot.atEnd);

        if (dayInfo.yomTov === JewishCalendar.TISHA_BEAV) {
            throw new NotificationException(this.A.TishaBeavMessage);
        }

        if (dayInfo.dayOfOmer !== -1) {
            const hour = env.now.getHours();
            if (hour >= 12 && hour <= 23) {
                if (!env.isLocationActive) {
                    throw new NotificationException(this.A.OmerCountUnusedLocationWarning);
                } else if (!env.hasLocation) {
                    throw new NotificationException(this.A.OmerCountNoLocationWarning);
                }
            }
        }
    }

    private isYomHaazmaut(): boolean {
        if (this.dayInfo.yomTov === JewishCalendar.YOM_HAATZMAUT) {
            return true;
        }

        const jc = cloneCalendar(this.dayInfo.jewishCalendar);
        forwardOneDay(jc);

        return legacyYomTovIndex(jc) === JewishCalendar.YOM_HAATZMAUT && this.ctx.env.now.getHours() > 12;
    }

    private addYomHaazmaut(): void {
        const P = (n: string) => this.P(n);
        const hodaa = new SpanModel(this.A.YomHaazmautARvitHodaaTitle);
        hodaa.add(new ParagraphModel(csFormat(this.A.PsalmTitle, numberFormatter.formatHebrewNumber(107)), P('Psalm107')));
        hodaa.add(new ParagraphModel(csFormat(this.A.PsalmTitle, numberFormatter.formatHebrewNumber(97)), P('Psalm97')));
        hodaa.add(new ParagraphModel(csFormat(this.A.PsalmTitle, numberFormatter.formatHebrewNumber(98)), P('Psalm98')));

        this.items.push(hodaa);
    }

    protected addVersesBeforeArvit(): void {}

    protected getShmaAndBlessings(): string[] {
        const T = this.T;
        return [
            T.VehuRachum,
            T.Barchu,
            T.BrachotBeforeShmaArvit,
            T.KriatShma1,
            T.KriatShma2,
            T.KriatShma3,
            T.BrachotAfterShmaArvit1,
            T.BrachotAfterShmaArvit2,
        ];
    }

    private async addShmoneEsre(): Promise<void> {
        const shmoneEsre = this.getShmoneEsre();
        await shmoneEsre.create(this.dayInfo);

        const shmoneEsreSpan = new SpanModel(shmoneEsre.title);

        shmoneEsreSpan.addRange(shmoneEsre.Items);

        this.items.push(shmoneEsreSpan);
    }

    protected abstract getShmoneEsre(): ShmoneEsreBase;

    private shouldShowVeyehiNoam(): boolean {
        const jc = cloneCalendar(this.dayInfo.jewishCalendar);

        if (jc.getDayOfWeek() === 1) {
            // = Motzaey Shabbat
            for (let i = 1; i <= 5; i++) {
                forwardOneDay(jc);

                switch (legacyYomTovIndex(jc)) {
                    case JewishCalendar.ROSH_HASHANA:
                    case JewishCalendar.YOM_KIPPUR:
                    case JewishCalendar.PESACH:
                    case JewishCalendar.SHAVUOS:
                    case JewishCalendar.SUCCOS:
                    case JewishCalendar.CHOL_HAMOED_PESACH:
                    case JewishCalendar.CHOL_HAMOED_SUCCOS:
                    case JewishCalendar.HOSHANA_RABBA:
                        return false;
                }
            }

            return true;
        }

        return false;
    }

    /** The nusach's sets of Kinnot on the night of Tisha B'Av, by where in Arvit they're said (issue #38). */
    protected kinnotSets(): ArvitKinnot {
        return {};
    }

    protected addPsalm121(): void {
        this.addSpan(this.A.Psalm121Title, this.P('Psalm121'));

        this.addSpanParagraphs(this.A.KadishYatomTitle, this.H.getKadishYatom(this.dayInfo, false));
    }

    protected abstract addEnding(): void;

    protected abstract addAleinuLeshabeach(): void;

    protected addSfiratHaOmer(): void {
        const T = this.T;
        const omer = this.dayInfo.dayOfOmer;

        if (omer < 0) {
            return;
        }

        const sfiratHaOmer = new SpanModel(this.A.OmerCountTitle);

        this.addTextBeforeSforatHaOmer(sfiratHaOmer);

        sfiratHaOmer.add(T.SfiratHaOmerBlessing);

        const days = omer === 1 ? null : T.SfiratHaOmer2To49.split('|');

        // omer - 2 because we subtract 1 for having zero-index and another 1 because our array starts from 2 and not 1.
        const omerDay = omer > 1 ? days![omer - 2] : null;
        let omerCount: string;

        if (omer === 1) {
            omerCount = T.SfiratHaOmer1;
        } else if (omer <= 6) {
            omerCount = csFormat(T.SfiratHaOmerShort_F0, omerDay);
        } else {
            let omerInWeeks = T.SfiratHaOmerWeeks.split('|')[Math.trunc(omer / 7) - 1];

            const omerDaysMod = (omer % 7) - 1;

            if (omerDaysMod >= 0) {
                omerInWeeks += T.SfiratHaOmerDays.split('|')[omerDaysMod];
            }

            const omerFormat = omer <= 10 ? T.SfiratHaOmerLong2_F1 : T.SfiratHaOmerLong_F1;

            omerCount = csFormat(omerFormat, omerDay, omerInWeeks);
        }

        sfiratHaOmer.add(omerCount);

        sfiratHaOmer.add(T.AfterSfiratHaOmer1, this.P('Psalm67'), T.AnnaBechoach);

        this.addTextAfterSforatHaOmer(sfiratHaOmer);

        this.items.push(sfiratHaOmer);
    }

    protected abstract addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void;

    protected addTextAfterSforatHaOmer(_sfiratHaOmer: SpanModel): void {}
}

export class ArvitSfard extends ArvitBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.Sfard];

    /** Issue #38: the Ashkenaz (Polin) Kinnot, which serve Sfard too; Ashkenaz inherits this. */
    protected kinnotSets(): ArvitKinnot {
        return { afterKaddish: 'AshkenazNight' };
    }

    protected addVersesBeforeArvit(): void {
        // Nusach sfard don't say Shir Hamaalot on Motzaey Shabbat:
        if (this.dayInfo.jewishCalendar.getDayOfWeek() !== 1) {
            this.addSpanParagraphs(this.A.VersesBeforeArvitTitle, [new ParagraphModel(this.T.VersesBeforeArvit), this.H.getHalfKadish(this.dayInfo)]);
        }
    }

    /**
     * Abroad, "ברוך ה' לעולם" follows the blessings after Shma, in Sfard and Ashkenaz alike. (The Xamarin app left it out
     * of Ashkenaz, issue #47.)
     */
    protected getShmaAndBlessings(): string[] {
        const texts = super.getShmaAndBlessings();

        if (!this.ctx.env.isInIsrael) {
            texts.push(this.T.InArvitInChul);
        }

        return texts;
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreSfard(this.ctx, Prayer.Arvit);
    }

    protected addEnding(): void {
        // Nusach Sfard ending: Barchu, Sfirat HaOmer (if relevant), Aleinu Leshabeach.
        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }

        this.addAleinuLeshabeach();
    }

    protected addAleinuLeshabeach(): void {
        const aleinu = new SpanModel(this.A.AleinuLeshabeachTitle);

        if (this.dayInfo.dayOfOmer === -1) {
            aleinu.add(this.T.Barchu);
        }

        aleinu.add(this.T.AleinuLeshabeach);

        this.items.push(aleinu);
    }

    protected addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void {
        sfiratHaOmer.add(this.T.Barchu);
        sfiratHaOmer.add(this.T.PreSfiratHaHomer);
    }

    protected addTextAfterSforatHaOmer(sfiratHaOmer: SpanModel): void {
        const T = this.T;
        const omer = this.dayInfo.dayOfOmer;
        const dayKabbalahDetail1 = T.SfiratHaOmerDaysKabbalah1.split('|')[(omer - 1) % 7];
        const dayKabbalahDetail2 = T.SfiratHaOmerDaysKabbalah2.split('|')[Math.trunc((omer - 1) / 7)];
        sfiratHaOmer.add(csFormat(T.AfterSfiratHaOmer2_F0, dayKabbalahDetail1, dayKabbalahDetail2));
    }
}

export class ArvitAshkenaz extends ArvitSfard {
    static readonly nusachs: readonly Nusach[] = [Nusach.Ashkenaz];

    protected getTitle(): string {
        return this.C.MaarivTitle;
    }

    protected addVersesBeforeArvit(): void {
        // Nusach Ashkenaz has no verses before Arvit:
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreAshkenaz(this.ctx, Prayer.Arvit);
    }

    protected addPsalm121(): void {}

    protected addEnding(): void {
        // Nusach Ashkenaz ending: Sfirat HaOmer (if relevant), Aleinu Leshabeach, Kadish yatom, Barchu, LeDavid (if relevant).
        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }

        this.addAleinuLeshabeach();

        if (shouldSayLeDavid(this.dayInfo)) {
            const ledavid = this.H.getPsalm(27);

            ledavid.addRange(this.H.getKadishYatom(this.dayInfo, true));

            this.items.push(ledavid);
        }
    }

    protected addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void {
        sfiratHaOmer.add(this.T.PreSfiratHaHomer);
    }

    protected addAleinuLeshabeach(): void {
        const aleinu = new SpanModel(this.A.AleinuLeshabeachTitle);

        aleinu.add(this.T.AleinuLeshabeach);

        aleinu.addRange(this.H.getKadishYatom(this.dayInfo, true));

        aleinu.add(this.T.Barchu);

        this.items.push(aleinu);
    }
}

export class ArvitEdotHaMizrach extends ArvitBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    /** Issue #38: Kinnot before Arvit, and after the Amida up to their Kaddish. */
    protected kinnotSets(): ArvitKinnot {
        return { beforeArvit: 'EdotMizrachBeforeArvit', afterAmida: 'EdotMizrachNight' };
    }

    /** The nusach's own texts, where they differ from the common ones (Baladi has its own). */
    protected get nusachTexts(): EdotHaMizrachPrayerTextProvider {
        return this.ctx.edot;
    }

    protected addVersesBeforeArvit(): void {
        if (this.dayInfo.jewishCalendar.isRoshChodesh()) {
            this.addSpan(this.A.BarchiNafshiTitle, this.P('Psalm104'));
        }

        this.addSpanParagraphs(this.A.VersesBeforeArvitTitle, [
            new ParagraphModel(this.nusachTexts.LeshemYichudArvit),
            new ParagraphModel(this.T.VersesBeforeArvit),
            this.H.getHalfKadish(this.dayInfo),
        ]);
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreEdotHamizrach(this.ctx, Prayer.Arvit);
    }

    protected addEnding(): void {
        // Edot HaMizrach: Barchu, Aleinu Leshabeach; with the Omer: Aleinu Leshabeach, Barchu, Sfirat HaOmer.
        this.addAleinuLeshabeach();

        if (this.dayInfo.dayOfOmer !== -1) {
            this.addSfiratHaOmer();
        }
    }

    protected addAleinuLeshabeach(): void {
        if (this.dayInfo.dayOfOmer === -1) {
            this.addSpan(this.A.AleinuLeshabeachTitle, this.T.Barchu, this.T.AleinuLeshabeach);
        } else {
            this.addSpan(this.A.AleinuLeshabeachTitle, this.T.AleinuLeshabeach);
        }
    }

    protected addTextBeforeSforatHaOmer(sfiratHaOmer: SpanModel): void {
        sfiratHaOmer.add(this.T.Barchu, this.nusachTexts.PreSfiratHaOmer1);
    }
}

/**
 * Nusach Baladi, in the Edot HaMizrach order with the Baladi texts. The Xamarin app had no Baladi Arvit (issue #47).
 */
export class ArvitBaladi extends ArvitEdotHaMizrach {
    static readonly nusachs: readonly Nusach[] = [Nusach.Baladi];

    /** Issue #38: Kinnot before Arvit, and once it's over (after Aleinu). */
    protected kinnotSets(): ArvitKinnot {
        return { beforeArvit: 'BaladiBeforeArvit', atEnd: 'BaladiNight' };
    }

    protected get nusachTexts(): EdotHaMizrachPrayerTextProvider {
        return this.ctx.baladi;
    }

    /** Baladi say "ברוך ה' לעולם" after Hashkiveinu always, in Israel too. */
    protected getShmaAndBlessings(): string[] {
        return [...super.getShmaAndBlessings(), this.T.InArvitInChul];
    }

    protected getShmoneEsre(): ShmoneEsreBase {
        return new ShmoneEsreBaladi(this.ctx, Prayer.Arvit);
    }
}
