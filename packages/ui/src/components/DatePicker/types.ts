import type { ComponentPropsWithRef } from 'react';
import type { ControlSize, FieldStatus, FieldVariant } from '../../core/forms/fieldAxes.js';
import type { DataAttributeValue } from '../../core/passiveRoot.js';
import type { CalendarDate, DateDisplayProps, DateValueProps } from '../Calendar/types.js';

type EditorAttribute =
  | 'id'
  | 'ref'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'aria-details'
  | 'aria-errormessage'
  | 'aria-invalid'
  | 'autoComplete'
  | 'autoFocus'
  | 'onChange'
  | 'onInput'
  | 'onFocus'
  | 'onBlur'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onInvalid'
  | 'onCompositionStart'
  | 'onCompositionUpdate'
  | 'onCompositionEnd'
  | 'onCopy'
  | 'onCut'
  | 'onPaste'
  | 'tabIndex';

type RootAttribute = 'className' | 'style' | 'dir' | 'lang' | 'hidden' | 'inert' | 'title';

export type DateEditorProps = Pick<ComponentPropsWithRef<'input'>, EditorAttribute> &
  Pick<ComponentPropsWithRef<'div'>, RootAttribute> &
  DateDisplayProps & {
    readonly [attribute: `data-${string}`]: DataAttributeValue;
    readonly size?: ControlSize | undefined;
    readonly width?: 'full' | 'auto' | undefined;
    readonly variant?: FieldVariant | undefined;
    readonly status?: FieldStatus | undefined;
    readonly disabled?: boolean | undefined;
    readonly readOnly?: boolean | undefined;
    readonly required?: boolean | undefined;
    readonly loading?: boolean | undefined;
    readonly clearable?: boolean | undefined;
    readonly form?: string | undefined;
    readonly open?: boolean | undefined;
    readonly defaultOpen?: boolean | undefined;
    readonly onOpenChange?: ((open: boolean) => void) | undefined;
  };

/** Props for an editable single-date field. */
export type DatePickerProps = DateEditorProps &
  DateValueProps<CalendarDate> & {
    readonly name?: string | undefined;
  };
