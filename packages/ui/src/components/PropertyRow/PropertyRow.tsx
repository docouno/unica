import { useId } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import type { PropertyRowProps, SettingsRowProps } from './types.js';
import './property-row.css';

/** Pairs a property name and supporting text with a value or its editor. */
export function PropertyRow({
  label,
  layout,
  description,
  descriptionId,
  controlId,
  status,
  children,
  className,
  ...props
}: PropertyRowProps): ReactElement {
  const generated = useId();
  const id = controlId ?? generated;
  const labelId = generated + '-label';
  const hasDescription =
    description !== null && description !== undefined && typeof description !== 'boolean';
  const helpId = hasDescription ? (descriptionId ?? generated + '-description') : undefined;
  const value =
    typeof children === 'function' ? children({ id, labelId, descriptionId: helpId }) : children;
  if (layout === 'compact') {
    return (
      <div {...props} className={cx('unica-property-row', className)}>
        <div className="unica-property-compact">
          <div className="unica-property-compact-label">
            {controlId ? (
              <label htmlFor={controlId} id={labelId}>
                {label}
              </label>
            ) : (
              <span id={labelId}>{label}</span>
            )}
            {status}
          </div>
          <div className="unica-property-compact-control">{value}</div>
          {hasDescription && (
            <div className="unica-property-compact-description" id={helpId}>
              {description}
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <div {...props} className={cx('unica-property-row', className)}>
      <div className="unica-property-row-grid">
        <div className="unica-property-row-copy">
          <div className="unica-property-row-heading">
            {controlId ? (
              <label htmlFor={controlId} id={labelId}>
                {label}
              </label>
            ) : (
              <span id={labelId}>{label}</span>
            )}
            {status}
          </div>
          {hasDescription && (
            <div className="unica-property-row-description" id={helpId}>
              {description}
            </div>
          )}
        </div>
        <div className="unica-property-row-control">{value}</div>
      </div>
    </div>
  );
}

/** Pairs a setting and its optional explanation with an application-supplied control. */
export function SettingsRow(props: SettingsRowProps): ReactElement {
  return <PropertyRow {...props} />;
}
