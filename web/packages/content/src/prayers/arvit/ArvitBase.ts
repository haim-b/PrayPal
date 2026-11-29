import { HebrewDateFormatter, JewishCalendar } from 'kosher-zmanim';
import { DayCritical, NotificationException } from '@praypal/contracts';
import { cloneCalendar, forwardOneDay, legacyYomTovIndex } from '../../day/calendar';
import { csFormat } from '../cs';
import { ParagraphModel, SpanModel, sectionedSpan } from '../models';
import { SpansPrayerBase } from '../PrayerBase';
import { ShmoneEsreBase } from '../shmone-esre';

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
    /**
     * Where Eicha is read (issue #57): before the set said at that point, or after the set's first section (למי
     * אבכה).
     */
    readonly eicha?: { readonly at: EichaPoint; readonly afterFirstSection?: boolean };
}

type EichaPoint = 'afterAmida' | 'afterKaddish' | 'atEnd';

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

        // Eicha and the Kinnot. Those said right after the Amida end with their own Kaddish, in place of this one.
        if (!this.addNightKinnot(kinnot, 'afterAmida')) {
            this.addSpanParagraphs(this.A.KadishShalemTitle, this.H.getFullKadish(dayInfo));
        }

        this.addNightKinnot(kinnot, 'afterKaddish');

        this.addPsalm121();

        this.addEnding();

        this.addNightKinnot(kinnot, 'atEnd');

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

    /**
     * The set of Kinnot said at `at`, with Eicha where the nusach reads it (issue #57): before the set, or after its
     * first section (למי אבכה), which then is a span of its own under its own title, so Eicha still comes before the
     * Kinnot. Returns whether the set was added.
     */
    private addNightKinnot(kinnot: ArvitKinnot, at: EichaPoint): boolean {
        const set = kinnot[at];
        const eicha = kinnot.eicha?.at === at && this.dayInfo.isTishaBeav ? this.H.getEicha() : undefined;
        const text = set && this.ctx.kinnotText(set);
        if (!eicha || !set || !text) {
            return this.addKinnot(set);
        }

        const rest = kinnot.eicha?.afterFirstSection ? text.search(/\n## /) : -1;
        if (rest === -1) {
            this.items.push(eicha);
            return this.addKinnot(set);
        }

        const [heading, ...body] = text.slice(0, rest).split('\n');
        const opening = new SpanModel(heading.replace(/^## /, ''));
        opening.add(
            ...body
                .join('\n')
                .split(/\n\s*\n/)
                .map((p) => p.trim())
                .filter((p) => p),
        );
        this.items.push(opening, eicha, sectionedSpan(this.ctx.kinnotTitle(set), text.slice(rest + 1)));
        return true;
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
