/** The size of the prayers' text: regular, large, or whatever the user pinches it to (issue #66). */
import type { SettingsManager } from './SettingsManager';

/** The choices of the size setting. */
export type TextSizeMode = 'regular' | 'large' | 'pinch';

/** Sizes are in pixels where the page's own font has 16. */
const REGULAR_TEXT_SIZE = 18;
const LARGE_TEXT_SIZE = 22;
export const MIN_TEXT_SIZE = 14;
export const MAX_TEXT_SIZE = 40;

/** Within the range, in steps too small to notice, so a trembling finger doesn't lay the text out again. */
export function clampTextSize(size: number): number {
    return Math.min(MAX_TEXT_SIZE, Math.max(MIN_TEXT_SIZE, Math.round(size * 2) / 2));
}

export function getTextSizeMode(settings: Pick<SettingsManager, 'get'>): TextSizeMode {
    if (settings.get('usePinchTextSize')) {
        return 'pinch';
    }
    return settings.get('useLargeFont') ? 'large' : 'regular';
}

/** The size texts are shown in. Until the first pinch it is the size that was chosen before pinching. */
export function getTextSize(settings: Pick<SettingsManager, 'get'>): number {
    const pinched = settings.get('pinchedTextSize');
    if (settings.get('usePinchTextSize') && pinched > 0) {
        return clampTextSize(pinched);
    }
    return settings.get('useLargeFont') ? LARGE_TEXT_SIZE : REGULAR_TEXT_SIZE;
}

/** In rem, so it follows the font size of the device. */
export function toCssTextSize(size: number): string {
    return `${size / 16}rem`;
}
