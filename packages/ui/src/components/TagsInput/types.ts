import type { ComponentPropsWithRef } from 'react';
import type { ControlSize, FieldStatus, FieldVariant } from '../../core/forms/fieldAxes.js';
import type { DataAttributeValue } from '../../core/passiveRoot.js';
import type { tagsInputOwnedAttributes } from './editor-props.js';

export interface TagsInputMessages {
  readonly add: string;
  readonly addLabel: string;
  readonly placeholder: string;
  readonly emptyReadOnly: string;
  readonly unaddedDraft: string;
  readonly limitReached: string;
  readonly pendingDraft: string;
  readonly required: string;
  readonly invalidNormalized: string;
  readonly removeLabel: (value: string) => string;
  readonly added: (count: number) => string;
  readonly removed: (value: string) => string;
  readonly duplicate: (value: string) => string;
  readonly invalidLine: (line: number, reason: string) => string;
  readonly limitExceeded: (max: number, remaining: number) => string;
  readonly atCapacity: (count: number, max: number) => string;
}

type AcceptedValue =
  | { readonly value: readonly string[]; readonly defaultValue?: never }
  | { readonly value?: undefined; readonly defaultValue?: readonly string[] | undefined };

type DraftValue =
  | { readonly inputValue: string; readonly defaultInputValue?: never }
  | { readonly inputValue?: undefined; readonly defaultInputValue?: string | undefined };

interface TagsInputOptions {
  readonly size?: ControlSize | undefined;
  readonly variant?: FieldVariant | undefined;
  readonly status?: FieldStatus | undefined;
  readonly loading?: boolean | undefined;
  readonly maxTags?: number | undefined;
  readonly messages?: Partial<TagsInputMessages> | undefined;
  readonly normalizeTag?: ((value: string) => string) | undefined;
  readonly validate?: ((value: string) => string | undefined) | undefined;
  readonly onValueChange?: ((value: readonly string[]) => void) | undefined;
  readonly onInputValueChange?: ((value: string) => void) | undefined;
  readonly inert?: boolean | undefined;
  readonly 'data-preview'?: never;
  readonly [data: `data-${string}`]: DataAttributeValue;
}

type OwnedAttribute = (typeof tagsInputOwnedAttributes)[number];

export type TagsInputProps = TagsInputOptions &
  AcceptedValue &
  DraftValue &
  Omit<
    ComponentPropsWithRef<'textarea'>,
    keyof TagsInputOptions | keyof AcceptedValue | OwnedAttribute
  > & {
    readonly [Key in OwnedAttribute]?: never;
  };
