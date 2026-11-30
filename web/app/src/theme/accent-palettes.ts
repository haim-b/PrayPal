/**
 * The accent colors the user can pick (issue #10), from the Material palette (https://www.materialpalette.com/), in its
 * order. Yellow, lime and amber are left out: too light for text on a light background.
 */

/** Shades 50 to 900, as Material gives them, and maybe a 950. */
type Shades =
    | readonly [string, string, string, string, string, string, string, string, string, string]
    | readonly [string, string, string, string, string, string, string, string, string, string, string];

export const ACCENT_PALETTES = {
    red: ['#FFEBEE', '#FFCDD2', '#EF9A9A', '#E57373', '#EF5350', '#F44336', '#E53935', '#D32F2F', '#C62828', '#B71C1C'],
    pink: [
        '#FCE4EC',
        '#F8BBD0',
        '#F48FB1',
        '#F06292',
        '#EC407A',
        '#E91E63',
        '#D81B60',
        '#C2185B',
        '#AD1457',
        '#880E4F',
    ],
    purple: [
        '#F3E5F5',
        '#E1BEE7',
        '#CE93D8',
        '#BA68C8',
        '#AB47BC',
        '#9C27B0',
        '#8E24AA',
        '#7B1FA2',
        '#6A1B9A',
        '#4A148C',
    ],
    deepPurple: [
        '#EDE7F6',
        '#D1C4E9',
        '#B39DDB',
        '#9575CD',
        '#7E57C2',
        '#673AB7',
        '#5E35B1',
        '#512DA8',
        '#4527A0',
        '#311B92',
    ],
    indigo: [
        '#E8EAF6',
        '#C5CAE9',
        '#9FA8DA',
        '#7986CB',
        '#5C6BC0',
        '#3F51B5',
        '#3949AB',
        '#303F9F',
        '#283593',
        '#1A237E',
    ],
    // The app's own blue, with its 950.
    blue: [
        '#E3F2FD',
        '#BBDEFB',
        '#90CAF9',
        '#64B5F6',
        '#42A5F5',
        '#2196F3',
        '#1E88E5',
        '#1976D2',
        '#1565C0',
        '#0D47A1',
        '#082C66',
    ],
    lightBlue: [
        '#E1F5FE',
        '#B3E5FC',
        '#81D4FA',
        '#4FC3F7',
        '#29B6F6',
        '#03A9F4',
        '#039BE5',
        '#0288D1',
        '#0277BD',
        '#01579B',
    ],
    cyan: [
        '#E0F7FA',
        '#B2EBF2',
        '#80DEEA',
        '#4DD0E1',
        '#26C6DA',
        '#00BCD4',
        '#00ACC1',
        '#0097A7',
        '#00838F',
        '#006064',
    ],
    teal: [
        '#E0F2F1',
        '#B2DFDB',
        '#80CBC4',
        '#4DB6AC',
        '#26A69A',
        '#009688',
        '#00897B',
        '#00796B',
        '#00695C',
        '#004D40',
    ],
    green: [
        '#E8F5E9',
        '#C8E6C9',
        '#A5D6A7',
        '#81C784',
        '#66BB6A',
        '#4CAF50',
        '#43A047',
        '#388E3C',
        '#2E7D32',
        '#1B5E20',
    ],
    lightGreen: [
        '#F1F8E9',
        '#DCEDC8',
        '#C5E1A5',
        '#AED581',
        '#9CCC65',
        '#8BC34A',
        '#7CB342',
        '#689F38',
        '#558B2F',
        '#33691E',
    ],
    orange: [
        '#FFF3E0',
        '#FFE0B2',
        '#FFCC80',
        '#FFB74D',
        '#FFA726',
        '#FF9800',
        '#FB8C00',
        '#F57C00',
        '#EF6C00',
        '#E65100',
    ],
    deepOrange: [
        '#FBE9E7',
        '#FFCCBC',
        '#FFAB91',
        '#FF8A65',
        '#FF7043',
        '#FF5722',
        '#F4511E',
        '#E64A19',
        '#D84315',
        '#BF360C',
    ],
    brown: [
        '#EFEBE9',
        '#D7CCC8',
        '#BCAAA4',
        '#A1887F',
        '#8D6E63',
        '#795548',
        '#6D4C41',
        '#5D4037',
        '#4E342E',
        '#3E2723',
    ],
    grey: [
        '#FAFAFA',
        '#F5F5F5',
        '#EEEEEE',
        '#E0E0E0',
        '#BDBDBD',
        '#9E9E9E',
        '#757575',
        '#616161',
        '#424242',
        '#212121',
    ],
    blueGrey: [
        '#ECEFF1',
        '#CFD8DC',
        '#B0BEC5',
        '#90A4AE',
        '#78909C',
        '#607D8B',
        '#546E7A',
        '#455A64',
        '#37474F',
        '#263238',
    ],
} as const satisfies Record<string, Shades>;

export type AccentName = keyof typeof ACCENT_PALETTES;

export const DEFAULT_ACCENT: AccentName = 'blue';

export const ACCENT_NAMES = Object.keys(ACCENT_PALETTES) as AccentName[];

/** The light accents, which take dark text (as Material advises), so it stays readable on them. */
const DARK_TEXT_ACCENTS: ReadonlySet<AccentName> = new Set<AccentName>(['cyan', 'lightGreen', 'orange', 'grey']);

const DARK_TEXT = 'rgba(0, 0, 0, 0.87)';

export function isAccentName(name: string): name is AccentName {
    return Object.prototype.hasOwnProperty.call(ACCENT_PALETTES, name);
}

/** The color of text on the accent (`accent.contrast`). */
export function accentContrast(name: AccentName): string {
    return DARK_TEXT_ACCENTS.has(name) ? DARK_TEXT : 'white';
}

const SHADE_NAMES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

/**
 * The accent's shades, by name (50 to 950), for the theme's `accent` tokens. Material stops at 900; a palette without
 * its own 950 gets the 900 darkened as much as the blue's 950 is.
 */
export function accentShades(name: AccentName): Readonly<Record<string, string>> {
    const shades: readonly string[] = ACCENT_PALETTES[name];
    return {
        ...Object.fromEntries(SHADE_NAMES.map((shade, i) => [String(shade), shades[i]])),
        950: shades[10] ?? darken(shades[9], 0.63),
    };
}

/** The color with each channel scaled by `factor`. */
function darken(hex: string, factor: number): string {
    const channels = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * factor));
    return '#' + channels.map((c) => c.toString(16).padStart(2, '0').toUpperCase()).join('');
}
