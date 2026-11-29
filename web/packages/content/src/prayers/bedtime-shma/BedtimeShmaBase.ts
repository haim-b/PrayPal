import { ParagraphsPrayerBase } from '../PrayerBase';

export abstract class BedtimeShmaBase extends ParagraphsPrayerBase {
    static readonly textName = 'BedtimeShma';

    protected getTitle(): string {
        return this.A.BedtimeShmaTitle;
    }
}
