import { ParagraphModel, RunModel, SpanModel } from '../models';
import { SpansPrayerBase } from '../PrayerBase';

/**
 * Kiddush Levanah, or Birkat HaLevanah as Edot HaMizrach and Baladi call it (issue #58). Its own parts are in the
 * nusach's prayer texts (`KiddushLevanah…` keys, from `tools/kiddush-levanah-import.ts`); the psalms, Aleinu and the
 * Kaddish are the app's.
 */
export abstract class KiddushLevanahBase extends SpansPrayerBase {
    protected getTitle(): string {
        return this.A.KiddushLevanahTitle;
    }

    protected async createOverride(): Promise<void> {
        this.showPrayerDirection();
        this.items.push(new SpanModel(this.getTitle()));
        this.addParts();
    }

    /** Adds the nusach's parts, psalms and Kaddish, in its order. */
    protected abstract addParts(): void;

    /** A part of the text (`KiddushLevanah<name>`), a paragraph for each paragraph of it. */
    protected addPart(name = ''): void {
        for (const paragraph of this.ctx.nusachText('KiddushLevanah' + name).split(/\n\s*\n/)) {
            this.current.add(paragraph);
        }
    }

    /** A psalm (or some of its verses), under its title. */
    protected addPsalm(num: number, verses?: readonly number[]): void {
        const psalm = verses ? this.H.getPsalmVerses(num, verses) : this.H.getPsalm(num);
        const paragraph = psalm.paragraphs[0];
        paragraph.title = psalm.title;
        this.current.add(paragraph);
    }

    /** A Kaddish, collapsed under its title. */
    protected addKadish(title: string, paragraphs: readonly ParagraphModel[]): void {
        const runs = paragraphs.flatMap((p, i) => (i === 0 ? [...p.content] : [new RunModel('\n\n'), ...p.content]));
        const kadish = new ParagraphModel(title, runs);
        kadish.isCollapsible = true;
        kadish.isKadishYatom = paragraphs.some((p) => p.isKadishYatom);
        this.current.add(kadish);
    }

    /** Aleinu in its own span, and the Kaddish Yatom after it. */
    protected addAleinuAndKadishYatom(): void {
        this.items.push(new SpanModel(this.A.AleinuLeshabeachTitle, this.T.AleinuLeshabeach));
        this.addKadish(this.A.KadishYatomTitle, this.H.getKadishYatom(this.dayInfo, false));
    }

    /** The span being added to. */
    private get current(): SpanModel {
        return this.items[this.items.length - 1];
    }
}
