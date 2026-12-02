import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import type { PropertyRowProps, SettingsRowProps } from './types.js';
import './property-row.css';

/** Pairs a property name and supporting text with a value or its editor. */
export function PropertyRow({
  label,
  description,
  descriptionId,
  controlId,
  status,
  children,
  className,
  ...props
}: PropertyRowProps): ReactElement {
  return (
    <div {...props} className={cx('unica-property-row', className)}>
      <div className="unica-property-row-grid">
        <div className="unica-property-row-copy">
          <div className="unica-property-row-heading">
            {controlId ? <label htmlFor={controlId}>{label}</label> : <span>{label}</span>}
            {status}
          </div>
          {description !== null &&
            description !== undefined &&
            typeof description !== 'boolean' && (
              <div className="unica-property-row-description" id={descriptionId}>
                {description}
              </div>
            )}
        </div>
        <div className="unica-property-row-control">{children}</div>
      </div>
    </div>
  );
}

/** Pairs a setting and its optional explanation with an application-supplied control. */
export function SettingsRow(props: SettingsRowProps): ReactElement {
  return <PropertyRow {...props} />;
}
