import type { ReactElement, ReactNode, RefObject } from 'react';
import { cx } from '../../core/cx.js';
import { isConnectedNode, isElementNode, isInertElement } from '../../core/dom.js';
import {
  FieldDangerGlyph,
  FieldInfoGlyph,
  FieldSuccessGlyph,
  FieldWarningGlyph,
} from '../../internal/glyphs/index.js';
import { Icon } from '../Icon/index.js';
import type { InputProps } from './types.js';
import './input.css';

const statusGlyphs = {
  info: FieldInfoGlyph,
  success: FieldSuccessGlyph,
  warning: FieldWarningGlyph,
  danger: FieldDangerGlyph,
};

export function canFocusInput(input: HTMLInputElement): boolean {
  return isConnectedNode(input) && !input.matches(':disabled') && !isInertElement(input);
}

interface InputFrameProps extends Pick<
  InputProps,
  | 'className'
  | 'style'
  | 'dir'
  | 'hidden'
  | 'inert'
  | 'iconLeft'
  | 'iconRight'
  | 'prefix'
  | 'suffix'
> {
  readonly input: RefObject<HTMLInputElement | null>;
  readonly frameRef?: RefObject<HTMLSpanElement | null> | undefined;
  readonly size: NonNullable<InputProps['size']>;
  readonly variant: NonNullable<InputProps['variant']>;
  readonly status: NonNullable<InputProps['status']>;
  readonly width: NonNullable<InputProps['width']>;
  readonly feedbackId: string | undefined;
  readonly children: ReactNode;
  readonly beforeStatus?: ReactNode;
  readonly afterStatus?: ReactNode;
}

export function InputFrame({
  input,
  frameRef,
  className,
  style,
  dir,
  hidden,
  inert,
  iconLeft,
  iconRight,
  prefix,
  suffix,
  size,
  variant,
  status,
  width,
  feedbackId,
  children,
  beforeStatus,
  afterStatus,
}: InputFrameProps): ReactElement {
  const StatusGlyph = status === 'neutral' ? null : statusGlyphs[status];

  return (
    <span
      ref={frameRef}
      className={cx('unica-input', className)}
      data-unica-form-field-glyph={StatusGlyph ? feedbackId : undefined}
      data-unica-input-size={size}
      data-unica-input-variant={variant}
      data-unica-input-status={status}
      data-unica-input-width={width}
      dir={dir}
      hidden={hidden}
      inert={inert}
      style={style}
      onClick={(event) => {
        const target = event.target;
        const node = input.current;
        if (
          !event.defaultPrevented &&
          isElementNode(target) &&
          !target.closest('input, button') &&
          node &&
          canFocusInput(node)
        ) {
          node.focus();
        }
      }}
    >
      {iconLeft && <Icon className="unica-input-icon" usage="slot" icon={iconLeft} size={size} />}
      {prefix && (
        <span className="unica-input-affix" aria-hidden="true" dir="auto">
          {prefix}
        </span>
      )}
      {children}
      {suffix && (
        <span className="unica-input-affix" aria-hidden="true" dir="auto">
          {suffix}
        </span>
      )}
      {beforeStatus}
      {StatusGlyph && <StatusGlyph className="unica-input-glyph unica-input-status" />}
      {afterStatus}
      {iconRight && !StatusGlyph && (
        <Icon className="unica-input-icon" usage="slot" icon={iconRight} size={size} />
      )}
    </span>
  );
}
