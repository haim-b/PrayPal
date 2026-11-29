/**
 * Imports the Kinnot for Tisha B'Av from Hebrew Wikisource (issue #38).
 *
 *   npm run kinnot          (from web/; needs network)
 *
 * Output (committed): packages/content/src/texts/Kinnot.json: "Title", and one entry per set whose value is the whole
 * text: each kinnah starts with a "## <title>" line, paragraphs are separated by blank lines. A set said at its own
 * point in the prayer (before Arvit, when the ark is opened) has its span's title under "<set>Title".
 *
 * The Ashkenaz (Polin) order serves nusach Sfard too; Edot HaMizrach and Baladi have their own pages. The pages' notes
 * on each kinnah's acrostic and author are left out; their instructions (such as which kinnah is said only on
 * Motzaei Shabbat) stay. The license, the niqqud conventions and the check are in `wikisource.ts`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markInstructions } from './instructions';
import { fetchRendered, findSuspectWords, toSections, type Section } from './wikisource';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(webRoot, 'packages/content/src/texts/Kinnot.json');

/**
 * A set of Kinnot: the sections of a page from the one `from` leads to up to (not including) the one `to` leads to,
 * or the page's end. A path is a run of headings, each searched for after the one before it.
 */
interface KinnotSet {
  readonly page: string;
  readonly from: readonly string[];
  readonly to?: readonly string[];
  /** Headings left out (Eicha itself, which the app doesn't have yet). */
  readonly skip?: readonly string[];
  /** The span's title, when not just "קינות". */
  readonly title?: string;
  /** The headings are numbers: the title adds the kinnah's first words. */
  readonly numbered?: boolean;
}

const ASHKENAZ = 'קינות לתשעה באב (אשכנז)';
const EDOT_NIGHT = 'סידור/נוסח עדות המזרח/קינות לתשעה באב';
const EDOT_DAY = 'סידור/נוסח עדות המזרח/תשעה באב/שחרית';
const BALADI = 'סידור/נוסח תימן בלדי/קינות לתשעה באב';

/** The sets, by the key Arvit and Shacharit look up. */
const SETS: Readonly<Record<string, KinnotSet>> = {
  AshkenazNight: { page: ASHKENAZ, from: ['קינות לליל תשעה באב'], to: ['קינות ליום תשעה באב'], numbered: true },
  AshkenazDay: { page: ASHKENAZ, from: ['קינות ליום תשעה באב'], to: ['קישורים חיצוניים'], numbered: true },

  EdotMizrachBeforeArvit: {
    page: EDOT_NIGHT,
    from: ['ליל תשעה באב', 'על נהרות'],
    to: ['ערבית'],
    title: 'קינות לפני ערבית',
  },
  // After the Amida: למי אבכה, Eicha, the Kinnot, and the ending with its Kaddish.
  EdotMizrachNight: { page: EDOT_NIGHT, from: ['קריאת איכה'], to: ['קינות ליום תשעה באב'], skip: ['איכה'] },
  EdotMizrachDayArk: {
    page: EDOT_DAY,
    from: ['בפתיחת ההיכל ובהוצאת הספר'],
    to: ['יתר הקינות'],
    title: 'קינות בפתיחת ההיכל',
  },
  EdotMizrachDay: { page: EDOT_DAY, from: ['יתר הקינות'] },

  BaladiBeforeArvit: {
    page: BALADI,
    from: ['ליל תשעה באב', 'לפני ערבית'],
    to: ['קריאת איכה'],
    title: 'קינות לפני ערבית',
  },
  // After Arvit: למי אבכה, Eicha, the Kinnot.
  BaladiNight: { page: BALADI, from: ['קריאת איכה'], to: ['תשעה באב שחרית'] },
  // After the Amida, Tachanun and Kaddish, up to and with the Kinnot as the Torah is taken out.
  BaladiDay: { page: BALADI, from: ['תשעה באב שחרית', 'וארץ שפל רומי'], to: ['קריאת התורה והמשך התפילה'] },
  // The comfort the prayer ends with.
  BaladiDayEnd: { page: BALADI, from: ['תרומם שפלה'], to: ['מנחה לתשעה באב'], title: 'נחמה' },
};

/** Words Wikisource left without a vowel that no general rule restores, and their corrections. */
const CORRECTIONS: Readonly<Record<string, string>> = {
  מאוּם: 'מְאוּם', // Daniel 1:4.
  כּׁהֲנִים: 'כֹּהֲנִים', // A shin's dot where the holam goes.
  בּצִמְאוֹן: 'בְּצִמְאוֹן',
  בּידֵי: 'בִּידֵי',
  בּיוֹם: 'בְּיוֹם',
  בִּרְחובוֹת: 'בִּרְחוֹבוֹת',
  הִצִּיתו: 'הִצִּיתוּ',
  שָׁלפוּ: 'שָׁלְפוּ',
  עֲדת: 'עֲדַת',
  בַּעבוֹדוֹת: 'בַּעֲבוֹדוֹת',
  עולָלַי: 'עוֹלָלַי',
  שׁובֵר: 'שׁוֹבֵר',
  כַּצּאֹן: 'כַּצֹּאן', // The holam on the alef.
  אֲשׁר: 'אֲשֶׁר',
  קדֶשׁ: 'קֹדֶשׁ',
  רׂאשׁ: 'רֹאשׁ', // A sin's dot where the holam goes.
  נְשׂוּאת: 'נְשׂוּאַת',
  // In the Kaddish.
  בְּחַיֵּיכון: 'בְּחַיֵּיכוֹן',
  וּבְיומֵיכוֹן: 'וּבְיוֹמֵיכוֹן',
};

/** Headings that misname their kinnah. */
const TITLE_CORRECTIONS: Readonly<Record<string, string>> = {
  'איכה ציון ההרגה': 'איכה צאן ההרגה',
};

/** Words the check flags that are left as Wikisource has them. */
const KNOWN_CORRECT: ReadonlySet<string> = new Set<string>([
  // "סָח יֻלּד בְּתֶלֶף" (in "אז בהלך ירמיהו"): the lamed's vowel is missing, but which one isn't certain, and
  // Sefaria's text is Wikisource's.
  'יֻלּד',
  // "וְשׁמְעֵךְ קוֹל תְּרָפַיִךְ" (in "איך נוי שדד"): likewise.
  'וְשׁמְעֵךְ',
]);

/** A note on the kinnah (its acrostic, author or sources), as opposed to an instruction for saying it. */
const NOTE = /^(סימן|מחבר|הקינה מיוסדת|הפיוט מיוסד|פסוקי איכה)/;

/** The pages' notes, in gray boxes; the scholarly ones go. */
function dropNotes(html: string): string {
  return html.replace(
    /<span style="background-color: #F3F6FB;"><small><font color="black"><span style="font-family:narkisim;">([\s\S]*?)<\/span><\/font><\/small><\/span>(<br \/>)?/g,
    (box: string, content: string) => (NOTE.test(content.replace(/<[^>]+>/g, '').trim()) ? '' : box),
  );
}

const POINTED = /[\u05B0-\u05BC]/;
const HEBREW_NUMBER = /^[א-ת]{1,3}$/;

/** A numbered kinnah's title: its number and first words, pointed ("א. זְכֹר יְיָ מֶה הָיָה לָנוּ"). */
function numberedTitle(section: Section): string {
  // The first pointed paragraph is the kinnah's; an instruction before it is unpointed.
  const firstLine = section.paragraphs.find((p) => POINTED.test(p))?.split('\n')[0] ?? '';
  const words = firstLine
    .split(/[/,.:;]/)[0]
    .replace(/[[\]()]/g, '')
    .split(/\s+/)
    .filter((w) => w)
    .slice(0, 5)
    .join(' ');
  return HEBREW_NUMBER.test(section.title) && words ? `${section.title}. ${words}` : section.title;
}

/** The index of the section `path` leads to, searching from `start`. */
function find(sections: readonly Section[], path: readonly string[], start: number, page: string): number {
  let index = start - 1;
  for (const title of path) {
    index = sections.findIndex((s, i) => i > index && s.title === title);
    if (index < 0) {
      throw new Error(`${page}: no heading "${path.join(' / ')}"`);
    }
  }
  return index;
}

function select(sections: readonly Section[], set: KinnotSet): Section[] {
  const from = find(sections, set.from, 0, set.page);
  const to = set.to ? find(sections, set.to, from + 1, set.page) : sections.length;
  return (
    sections
      .slice(from, to)
      .filter((s) => !set.skip?.includes(s.title))
      // A placeholder ("…", for a kinnah given elsewhere) is not a paragraph, nor is a note outside a gray box.
      .map((s) => ({
        ...s,
        paragraphs: s.paragraphs.filter((p) => /[א-ת]/.test(p) && !(NOTE.test(p) && !POINTED.test(p))),
      }))
      // A heading whose paragraphs are all under sub-headings (such as "קינות") is left out.
      .filter((s) => s.paragraphs.length > 0)
  );
}

async function main(): Promise<void> {
  // The section's title in the prayers.
  const result: Record<string, string> = { Title: 'קינות' };
  const pages = new Map<string, Section[]>();
  let suspectCount = 0;

  for (const [key, set] of Object.entries(SETS)) {
    let sections = pages.get(set.page);
    if (!sections) {
      const { html, revid } = await fetchRendered(set.page);
      sections = toSections(dropNotes(html), { corrections: CORRECTIONS });
      pages.set(set.page, sections);
      console.log(`${set.page} (revision ${revid})`);
    }

    const kinnot = select(sections, set);
    const titleOf = (s: Section) => (set.numbered ? numberedTitle(s) : (TITLE_CORRECTIONS[s.title] ?? s.title));
    const text = kinnot.map((s) => `## ${titleOf(s)}\n${s.paragraphs.join('\n\n')}`).join('\n\n');
    result[key] = markInstructions(text);
    if (set.title) {
      result[`${key}Title`] = set.title;
    }

    const suspects = findSuspectWords(text, KNOWN_CORRECT);
    suspectCount += suspects.length;
    console.log(`${key}: ${kinnot.length} kinnot, ${text.length} characters`);
    console.log(`  ${kinnot.map(titleOf).join(' | ')}`);
    for (const suspect of suspects) {
      console.log(`  suspect: ${suspect}`);
    }
  }

  writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
  console.log(`Wrote ${output}. ${suspectCount} words to review.`);
}

await main();
