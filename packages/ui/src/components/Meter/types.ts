import type { CSSProperties } from 'react';
import type { MessageOverrides } from '../../core/messages.js';
import type { PassiveIndicatorProps } from '../../core/passiveRoot.js';
import type { VizSeries } from '../../internal/viz.js';

export interface MeterMessages {
  readonly excluded: string;
  readonly overLimit: string;
  readonly unavailable: string;
  readonly of: string;
}

export type MeterProps = Omit<
  PassiveIndicatorProps<'span'>,
  'aria-valuetext' | 'aria-label' | 'aria-labelledby' | 'style'
> & {
  readonly 'aria-label'?: never;
  readonly 'aria-labelledby'?: never;
  readonly 'aria-valuetext'?: never;
  readonly style?:
    (CSSProperties & { readonly '--meter-fill-opacity'?: number | undefined }) | undefined;
  readonly label: string;
  readonly value: number | null;
  readonly max: number;
  readonly unit?: string | undefined;
  readonly series?: VizSeries | undefined;
  readonly excluded?: boolean | undefined;
  readonly statusInRow?: boolean | undefined;
  readonly caption?: string | undefined;
  readonly valueText?: string | undefined;
  readonly locale?: string | undefined;
  readonly messages?: MessageOverrides<MeterMessages> | undefined;
};
