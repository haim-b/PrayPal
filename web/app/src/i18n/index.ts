import i18next from 'i18next';
import { csFormat } from '@praypal/content';
import he from './he.json';

/**
 * Strings that are new in this app, or that replace the Xamarin text (`he.json` is generated from the .resx files).
 * The `app.common.*` keys are the ones mvvm-lib-local reads.
 */
const additions = {
    app: {
        common: {
            Error: 'שגיאה',
            viewFailed: 'לא ניתן להציג את החלק הזה.',
            tryAgain: 'לנסות שוב',
        },
    },
    // The Xamarin text listed Xamarin's libraries.
    AboutText2:
        'נעשה שימוש ב:\n- ספריית הזמנים KosherZmanim\n- React, Chakra UI, MobX\n- Capacitor\n- נוסח הסליחות לתעניות, הקינות לתשעה באב וברכת הלבנה בנוסח בלדי מתוך ויקיטקסט (he.wikisource.org), ברישיון CC BY-SA 4.0\n- נוסח קידוש לבנה באשכנז, ספרד ועדות המזרח מתוך ספריא (sefaria.org): סידור מצודה (CC BY), תורת אמת ומהדורת Shaliehsaboo\n- נוסח ברכת המזון, קריאת שמע שעל המיטה, תפילת הדרך והדלקת נרות חנוכה בנוסח בלדי מתוך התכלאל באתר יד מאיר (yadmeir.co.il)',
    Back: 'חזרה',
    Close: 'סגירה',
    More: 'עוד',
    JumpToSection: 'מעבר לחלק בטקסט',
    LoadingText: 'טוען…',
    Refresh: 'רענון',
    PullToRefresh: 'משיכה לרענון',
    ReleaseToRefresh: 'שחרור לרענון',
    TodayCommandTitle: 'היום',
    NextMonth: 'החודש הבא',
    PreviousMonth: 'החודש הקודם',
    Year: 'שנה',
    Month: 'חודש',
    JerusalemTimesNotice: 'הזמנים מחושבים לפי ירושלים. כדי לחשב לפי המיקום שלך, יש לאפשר מיקום בהגדרות.',
    EndOfShmaSoonNotice: 'סוף זמן קריאת שמע בעוד {0} דק׳ ({1})',
    UnitsTitle: 'המרת מידות',
    UnitsLength: 'אורך',
    UnitsVolume: 'נפח',
    UnitsAmount: 'כמות',
    UnitsUnit: 'יחידה',
    UnitsOpinion: 'שיטה',
    UnitsOpinionNaeh: 'הגר״ח נאה',
    UnitsOpinionChazonIsh: 'החזון איש',
    UnitsOpinionNaehDetails: 'אמה 48 ס״מ, ביצה 57.6 סמ״ק',
    UnitsOpinionChazonIshDetails: 'אמה 57.6 ס״מ, ביצה 100 סמ״ק',
    UnitsTraditional: 'מידות חז״ל',
    UnitsModern: 'מידות של היום',
    UnitsTapToConvert: 'הקשה על יחידה ממירה ממנה.',
    KiddushLevanahUntil: 'עד {0}',
    CompassLocationPermissionNeeded: 'כדי להציג את הכיוון יש לאפשר גישה למיקום.',
    AllowAccess: 'לאפשר גישה',
    CompassPermissionNeeded: 'כדי להציג את הכיוון יש לאפשר גישה לחיישני התנועה.',
    CameraNotSupported: 'המצלמה אינה זמינה במכשיר הזה.',
    CameraBusy: 'לא ניתן לפתוח את המצלמה כרגע. ייתכן שאפליקציה אחרת משתמשת בה.',
    CameraPermissionNeeded: 'כדי להציג את המראה יש לאפשר גישה למצלמה.',
    ContactUsLabel: 'הערות והצעות:',
    ReportIssueDescription: 'לדיווח על טעויות, באגים, הצעות או סתם מילה טובה. הדיווח נפתח ב-GitHub, ונדרש חשבון GitHub.',
    ReportIssueButton: 'דיווח',
    ReportIssueBody: '**מה קרה, או מה כדאי לשנות?**\n\n\n**איפה באפליקציה?**\n\n\n---\nנוסח: {0}\nמכשיר: {1}',
    MeeinShaloshNothingSelected: 'יש לבחור מה אכלת או שתית.',
};

export const resources = { ...he, ...additions };

void i18next.init({
    lng: 'he',
    fallbackLng: 'he',
    resources: { he: { translation: resources } },
    interpolation: { escapeValue: false },
    initAsync: false,
});

/** A translated string. */
export function t(key: string): string {
    return i18next.t(key);
}

/** A translated .NET format string (`{0}`), filled with `args`. */
export function tf(key: string, ...args: unknown[]): string {
    return csFormat(i18next.t(key), ...args);
}
