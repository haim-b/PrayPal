import { useMemo } from 'react';

/** Pixels per rem, for APIs such as virtualizers that measure in pixels. */
export function useRootFontSize(): number {
  return useMemo(() => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, []);
}
