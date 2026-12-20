import type { ReactNode } from 'react';
import type { MessageOverrides } from '../../core/messages.js';
import type { VizRootProps, VizSeries } from '../../internal/viz.js';

export interface AllocationItem {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly series: VizSeries;
  readonly excluded?: number | undefined;
  readonly detail?: string | undefined;
}

export interface AllocationBarMessages {
  readonly limit: (amount: string, unit: string) => string;
  readonly available: (amount: string) => string;
  readonly overLimit: (amount: string) => string;
  readonly excluded: (amount: string) => string;
}

type Selection =
  | {
      readonly selectionMode?: 'none' | undefined;
      readonly value?: never;
      readonly defaultValue?: never;
      readonly onValueChange?: never;
    }
  | {
      readonly selectionMode: 'single' | 'multiple';
      readonly value?: readonly string[] | undefined;
      readonly defaultValue?: readonly string[] | undefined;
      readonly onValueChange: (ids: string[]) => void;
    };

export type AllocationBarProps = VizRootProps &
  Selection & {
    readonly label: string;
    readonly items: readonly AllocationItem[];
    readonly max: number;
    readonly unit?: string | undefined;
    readonly locale?: string | undefined;
    readonly messages?: MessageOverrides<AllocationBarMessages> | undefined;
    readonly summary?: ReactNode;
    readonly formatValue?: ((amount: number, item: AllocationItem) => ReactNode) | undefined;
  };
