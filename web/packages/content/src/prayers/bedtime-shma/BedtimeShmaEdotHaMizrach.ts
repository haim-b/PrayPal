import { Nusach } from '@praypal/contracts';
import { csFormat } from '../cs';
import { BedtimeShmaBase } from './BedtimeShmaBase';

export class BedtimeShmaEdotHaMizrach extends BedtimeShmaBase {
    static readonly nusachs: readonly Nusach[] = [Nusach.EdotMizrach];

    protected async createOverride(): Promise<void> {
        const T = this.T;
        const E = this.ctx.edot;
        const env = this.ctx.env;
        const dayInfo = this.dayInfo;

        const afterChazot = env.now.getTime() >= env.nightChatzot.getTime();

        const bedtimeShma2 = afterChazot ? E.BedtimeShma2AfterChatzot : E.BedtimeShma2;

        let bedtimeShma6: string | null = null;

        try {
            const parts = E.BedtimeShma6.split('|');
            const index = dayInfo.jewishCalendar.getDayOfWeek() - 1;
            if (index >= 0 && index < parts.length) {
                bedtimeShma6 = csFormat(this.A.ThreeTimesInst_F0, parts[index]);
            }
        } catch {
            // As in C#: ignored.
        }

        this.addText(T.BedtimeShma1);
        this.addText(bedtimeShma2);
        this.addText(T.KriatShma1);
        this.addText(T.KriatShma2);
        this.addText(T.KriatShma3);
        this.addText(T.BedtimeShma3);
        this.addText(T.BedtimeShma4);
        this.addText(T.BedtimeShma5);

        if (dayInfo.isTachanunDay(Nusach.EdotMizrach) || afterChazot) {
            if (!afterChazot) {
                // As in C#, this is the Add(text, title) overload: the second Viduy text becomes the title.
                this.addText(T.Viduy1, T.Viduy2);
            } else if (dayInfo.isTachanunDay(Nusach.EdotMizrach)) {
                // The C# code meant to check the previous day here, but checks the same day.
                this.addText(T.Viduy1);
                this.addText(T.Viduy2);
            }
        }

        this.addText(T.AnnaBechoach);
        this.addText(bedtimeShma6 as string);
        this.addText(T.BedtimeShma7);
    }
}
