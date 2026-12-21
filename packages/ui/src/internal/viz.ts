import { useMemo, type ComponentPropsWithRef } from 'react';
import { useUnicaLocale } from '../core/messages.js';
import type { DataAttributeValue } from '../core/passiveRoot.js';
import { withoutOwnedAttributes } from '../core/withoutOwnedAttributes.js';

const owned = [
  'role',
  'tabIndex',
  'children',
  'dangerouslySetInnerHTML',
  'contentEditable',
  'aria-label',
  'aria-labelledby',
  'aria-valuetext',
] as const;
type Owned = (typeof owned)[number];

export type VizRootProps = Omit<ComponentPropsWithRef<'div'>, Owned | 'defaultValue'> &
  Readonly<Partial<Record<Owned, never>>> & {
    readonly [attribute: `data-${string}`]: DataAttributeValue;
  };

// A spread can carry attributes that bypass excess property checks.
const reserved = new Set(owned.map((name) => name.toLowerCase()));
export function vizRootAttributes<Props extends object>(props: Props): Props {
  return withoutOwnedAttributes(props, reserved);
}

export type VizSeries = 1 | 2 | 3 | 4 | 5 | 6;

export function seriesColor(series: VizSeries): string {
  return 'var(--series-' + series + ')';
}

export function useVizNumbers(locale: string | undefined): Intl.NumberFormat {
  const inherited = useUnicaLocale();
  const tag = locale ?? inherited ?? 'en-US';
  return useMemo(() => {
    // All readings are nonnegative, including measurements rounded to -0.
    const options = {
      maximumSignificantDigits: 21,
      maximumFractionDigits: 20,
      roundingPriority: 'morePrecision',
      signDisplay: 'never',
    } as const;
    try {
      return new Intl.NumberFormat([tag, 'en-US'], options);
    } catch {
      return new Intl.NumberFormat('en-US', options);
    }
  }, [tag]);
}
