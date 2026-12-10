import type { ComponentPropsWithRef, KeyboardEvent, MouseEvent, ReactNode, RefObject } from 'react';
import type { SIZE } from '../../consts.js';
import type { GlyphSource } from '../../core/glyph.js';
import type { CommandPaletteMessages, MessageOverrides } from '../../core/messages.js';
import type { ExactAxisSubset } from '../../types.js';
import type {
  COMMAND_PALETTE_HINT_ALIGN,
  COMMAND_PALETTE_WIDTH,
  COMMAND_TRIGGER_SIZE,
  COMMAND_TRIGGER_WIDTH,
} from './consts.js';

export type { CommandPaletteMessages } from '../../core/messages.js';

export type CommandTriggerSize = ExactAxisSubset<
  typeof SIZE,
  typeof COMMAND_TRIGGER_SIZE
>[keyof typeof COMMAND_TRIGGER_SIZE];

export type CommandTriggerWidth =
  (typeof COMMAND_TRIGGER_WIDTH)[keyof typeof COMMAND_TRIGGER_WIDTH];

export type CommandPaletteWidth = ExactAxisSubset<
  typeof SIZE,
  typeof COMMAND_PALETTE_WIDTH
>[keyof typeof COMMAND_PALETTE_WIDTH];

export type CommandPaletteHintAlign =
  (typeof COMMAND_PALETTE_HINT_ALIGN)[keyof typeof COMMAND_PALETTE_HINT_ALIGN];

export interface CommandPaletteSelectModifiers {
  readonly meta: boolean;
  readonly ctrl: boolean;
  readonly shift: boolean;
  readonly alt: boolean;
}

export interface CommandPaletteSelectDetail {
  readonly value: string;
  readonly modifiers: CommandPaletteSelectModifiers;
  readonly event: KeyboardEvent<HTMLInputElement> | MouseEvent<HTMLDivElement>;
}

type CommandTriggerName =
  | { readonly placeholder: string }
  | { readonly 'aria-label': string }
  | { readonly 'aria-labelledby': string };

export type CommandTriggerProps = Omit<
  ComponentPropsWithRef<'button'>,
  'type' | 'children' | 'dangerouslySetInnerHTML'
> &
  CommandTriggerName & {
    readonly icon?: GlyphSource | undefined;
    readonly placeholder?: ReactNode | undefined;
    readonly shortcut?: ReactNode | readonly string[] | undefined;
    readonly size?: CommandTriggerSize | undefined;
    readonly width?: CommandTriggerWidth | undefined;
    readonly disabled?: boolean | undefined;
  };

export interface CommandPaletteProps extends Omit<
  ComponentPropsWithRef<'dialog'>,
  | 'open'
  | 'role'
  | 'closedBy'
  | 'popover'
  | 'tabIndex'
  | 'autoFocus'
  | 'inert'
  | 'hidden'
  | 'aria-modal'
  | 'onToggle'
  | 'onBeforeToggle'
  | 'dangerouslySetInnerHTML'
> {
  readonly open?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly width?: CommandPaletteWidth | undefined;
  readonly dismissOnBackdrop?: boolean | undefined;
  readonly returnFocus?: RefObject<HTMLElement | null> | undefined;
  readonly messages?: MessageOverrides<CommandPaletteMessages> | undefined;
}

export interface CommandPaletteInputProps extends Omit<
  ComponentPropsWithRef<'input'>,
  | 'accept'
  | 'alt'
  | 'aria-activedescendant'
  | 'aria-autocomplete'
  | 'aria-controls'
  | 'aria-expanded'
  | 'capture'
  | 'checked'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'defaultChecked'
  | 'defaultValue'
  | 'formAction'
  | 'formEncType'
  | 'formMethod'
  | 'formNoValidate'
  | 'formTarget'
  | 'height'
  | 'max'
  | 'min'
  | 'prefix'
  | 'role'
  | 'size'
  | 'src'
  | 'step'
  | 'type'
  | 'value'
  | 'width'
> {
  readonly icon?: GlyphSource | undefined;
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly onClear?: (() => void) | undefined;
  readonly clearLabel?: string | undefined;
  readonly trailing?: ReactNode | undefined;
}

export type CommandPaletteListProps = Omit<
  ComponentPropsWithRef<'div'>,
  'role' | 'dangerouslySetInnerHTML'
>;

export interface CommandPaletteGroupProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'role' | 'dangerouslySetInnerHTML'
> {
  readonly label?: string | undefined;
}

export interface CommandPaletteItemProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'role' | 'aria-selected' | 'aria-disabled' | 'title' | 'onSelect' | 'dangerouslySetInnerHTML'
> {
  readonly value: string;
  readonly icon?: GlyphSource | undefined;
  readonly title?: ReactNode | undefined;
  readonly meta?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly trailing?: ReactNode | undefined;
  readonly disabled?: boolean | undefined;
  readonly onSelect?: ((detail: CommandPaletteSelectDetail) => void) | undefined;
}

export type CommandPaletteEmptyProps = Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
>;

export type CommandPaletteFooterProps = Omit<
  ComponentPropsWithRef<'footer'>,
  'dangerouslySetInnerHTML'
>;

export interface CommandPaletteHintProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'dangerouslySetInnerHTML'
> {
  readonly align?: CommandPaletteHintAlign | undefined;
}
