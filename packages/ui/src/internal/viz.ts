import { useMemo } from 'react';
import { useUnicaLocale } from '../core/messages.js';

export type VizSeries = 1 | 2 | 3 | 4 | 5 | 6;

export function seriesColor(series: VizSeries): string {
  return 'var(--series-' + series + ')';
}

export function useVizNumbers(locale: string | undefined): Intl.NumberFormat {
  const inherited = useUnicaLocale();
  const tag = locale ?? inherited ?? 'en-US';
  return useMemo(() => {
    try {
      return new Intl.NumberFormat([tag, 'en-US'], { maximumSignificantDigits: 21 });
    } catch {
      return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 21 });
    }
  }, [tag]);
}
