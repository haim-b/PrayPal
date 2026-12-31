/** Shows a prayer as the user prays it: in a minyan, leading it, or alone (issue #70). */
import { isTextContent, PrayingMode, type Paragraph, type ParagraphPart, type Run, type Section, type TextDocument } from '@praypal/contracts';
import AppResources from '../texts/AppResources.json';

/** The prayers that have modes. */
const TEXTS_WITH_MODES: readonly string[] = ['Shacharit', 'Mincha', 'Arvit'];

export function hasPrayingModes(textName: string): boolean {
    return TEXTS_WITH_MODES.includes(textName);
}

/** Kadishim whose sections have no heading: the panel has the title. Kadish Yatom has one, so it's easy to find. */
const KADISH_PANEL_TITLES: readonly string[] = [AppResources.HaziKadishTitle, AppResources.KadishShalemTitle, AppResources.KadishDerabananTitle];

/** Headings that mean nothing alone; what else is said under them stays, under the heading before. */
const MINYAN_TITLES: readonly string[] = [
    ...KADISH_PANEL_TITLES,
    AppResources.KadishYatomTitle,
    AppResources.AfterHazarahTitle,
];

const REPETITION_TITLE_SUFFIX = ' – חזרת הש״ץ';
const MIDOT_ALONE_NOTE = 'ביחיד קוראים את י״ג המידות בטעמי המקרא, כקורא בתורה:';
const MOURNER_HALLEL_NOTE = 'רבים אינם אומרים הלל של ראש חודש בבית האבל.';

const instructionRun = (text: string): Run => ({ text, isHighlighted: false, isBold: false, isInstruction: true });
const breakRun = (text: string): Run => ({ text, isHighlighted: false, isBold: false });

export function applyPrayingMode(document: TextDocument, mode: PrayingMode): TextDocument {
    const sections = document.sections
        .flatMap((section) => (mode === PrayingMode.Regular ? [section] : splitAmida(section, mode)))
        .map((section) => (mode === PrayingMode.Alone ? withoutMinyan(section) : section))
        .map((section) => joinParts(section, mode))
        .map(withTitleInPanel)
        .filter((section) => section.paragraphs.length > 0);

    return { ...document, sections };
}

/**
 * An Amida that is repeated, without the repetition's parts. For the chazan the whole repetition follows it, with the
 * Kadish that may end the section. Other sections stay as they are.
 */
function splitAmida(section: Section, mode: PrayingMode): Section[] {
    const lastSilent = section.paragraphs.findLastIndex((p) => p.isSilentOnly);
    if (lastSilent === -1) {
        return [section];
    }

    const amida = section.paragraphs.slice(0, lastSilent + 1);
    const after = section.paragraphs.slice(lastSilent + 1);
    const silent = amida
        .filter((p) => p.part !== 'repetition' && p.part !== 'congregation')
        // Without the mark, the reader has no button for the repetition.
        .map((p) => ({ ...p, isSilentOnly: undefined }));

    if (mode === PrayingMode.Alone) {
        return [{ ...section, paragraphs: [...silent, ...after] }];
    }

    // The chazan says the Kdusha and Birkat Cohanim, so they're open; the congregation says Modim DeRabanan.
    const repetition = amida.filter((p) => !p.isSilentOnly).map((p) => (p.part === 'repetition' ? { ...p, isExpanded: true } : p));
    return [
        { ...section, paragraphs: silent },
        { ...section, title: (section.title ?? '') + REPETITION_TITLE_SUFFIX, paragraphs: [...repetition, ...after] },
    ];
}

function withoutMinyan(section: Section): Section {
    const paragraphs = section.paragraphs.flatMap((p): Paragraph[] => {
        switch (p.part) {
            case 'kadish':
                return [];
            case 'minyan':
                return p.aloneContent ? [{ ...p, content: p.aloneContent }] : [];
            case 'midot':
                return isTextContent(p.content) ? [{ ...p, content: [instructionRun(MIDOT_ALONE_NOTE + '\n'), ...p.content] }] : [p];
            default:
                return [p];
        }
    });

    let title = section.title;
    if (paragraphs.some((p) => p.part === 'torahReading')) {
        title = AppResources.TorahReadingTitle;
    } else if (title !== undefined && MINYAN_TITLES.includes(title)) {
        title = undefined;
    }
    return { ...section, title, paragraphs };
}

function withTitleInPanel(section: Section): Section {
    const isInPanel = KADISH_PANEL_TITLES.includes(section.title ?? '') && section.paragraphs.some((p) => p.part === 'kadish');
    return isInPanel ? { ...section, isTitleInPanel: true } : section;
}

/** Joins each Kadish into one paragraph that opens and closes, and so the other parts that are shown closed. */
function joinParts(section: Section, mode: PrayingMode): Section {
    const joined: ParagraphPart[] = ['kadish', 'mournerHallel'];
    if (mode === PrayingMode.Alone) {
        joined.push('torahReading');
    }

    const paragraphs: Paragraph[] = [];
    let group: Paragraph[] = [];
    const endGroup = () => {
        if (group.length > 0) {
            paragraphs.push(joinGroup(group, section.title, mode));
            group = [];
        }
    };

    for (const p of section.paragraphs) {
        const isJoined = p.part !== undefined && joined.includes(p.part);
        // A Kadish that follows another starts with its title.
        if (!isJoined || p.part !== group[0]?.part || (p.part === 'kadish' && p.title)) {
            endGroup();
        }
        if (isJoined) {
            group.push(p);
        } else {
            paragraphs.push(p);
        }
    }
    endGroup();

    return { ...section, paragraphs };
}

function joinGroup(group: readonly Paragraph[], sectionTitle: string | undefined, mode: PrayingMode): Paragraph {
    const [first] = group;
    const isKadish = first.part === 'kadish';
    const content = group.flatMap((p, index): Run[] => [
        ...(index > 0 ? [breakRun('\n\n')] : []),
        // The readers' titles stay inside.
        ...(!isKadish && p.title ? [instructionRun(p.title + '\n')] : []),
        ...(isTextContent(p.content) ? p.content : []),
    ]);

    return {
        ...first,
        title: (isKadish ? first.title : undefined) ?? sectionTitle,
        content: first.part === 'mournerHallel' ? [instructionRun(MOURNER_HALLEL_NOTE + '\n\n'), ...content] : content,
        isCollapsible: true,
        // The chazan says the Kadishim, except the mourners'.
        isExpanded: isKadish && !first.isKadishYatom && mode === PrayingMode.Chazan,
    };
}
