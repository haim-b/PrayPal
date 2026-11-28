import { useEffect, useState } from 'react';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function prefersDark(): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches === true;
}

/**
 * Applies the theme to the page: Chakra's dark tokens follow the `dark` class on `<html>`.
 * `mode` undefined follows the system, and keeps following it while the app is open.
 */
export function useColorMode(mode: 'light' | 'dark' | undefined): void {
    const [systemDark, setSystemDark] = useState(prefersDark);

    useEffect(() => {
        const query = window.matchMedia?.(DARK_QUERY);
        if (!query) {
            return;
        }
        const onChange = () => setSystemDark(query.matches);
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
    }, []);

    const isDark = mode ? mode === 'dark' : systemDark;

    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', isDark);
        root.classList.toggle('light', !isDark);
        root.style.colorScheme = isDark ? 'dark' : 'light';
    }, [isDark]);
}
