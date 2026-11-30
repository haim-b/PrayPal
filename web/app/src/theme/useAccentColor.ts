import { useEffect } from 'react';
import { accentContrast, accentShades, DEFAULT_ACCENT, isAccentName } from './accent-palettes';

/**
 * Applies the accent color the user picked (issue #10): the theme's `accent` shades are CSS variables, which the accent
 * tokens (`accent.solid` and so on) are made of, so setting them on `<html>` recolors the whole app.
 */
export function useAccentColor(name: string): void {
    useEffect(() => {
        const style = document.documentElement.style;
        const accent = isAccentName(name) ? name : DEFAULT_ACCENT;
        for (const [shade, value] of Object.entries(accentShades(accent))) {
            style.setProperty(`--chakra-colors-accent-${shade}`, value);
        }
        // Light accents take dark text.
        style.setProperty('--chakra-colors-accent-contrast', accentContrast(accent));
    }, [name]);
}
