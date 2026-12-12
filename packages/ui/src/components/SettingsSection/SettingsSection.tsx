import { useId } from 'react';
import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { Text } from '../Text/index.js';
import { Title } from '../Title/index.js';
import type { SettingsGroupProps, SettingsSectionProps } from './types.js';
import './settings-section.css';

/** Labels a section of settings with its visible heading and optional supporting copy. */
export function SettingsSection({
  title,
  level = 'h2',
  description,
  action,
  children,
  className,
  ...props
}: SettingsSectionProps): ReactElement {
  const titleId = useId();
  return (
    <section
      {...props}
      aria-labelledby={titleId}
      className={cx('unica-settings-section', className)}
    >
      <header className="unica-settings-section-header">
        <div className="unica-settings-section-copy">
          <Title id={titleId} as={level} size="heading-s">
            {title}
          </Title>
          {hasSlotContent(description) && (
            <Text as="div" color="secondary" size="body-s">
              {description}
            </Text>
          )}
        </div>
        {hasSlotContent(action) && <div className="unica-settings-section-action">{action}</div>}
      </header>
      {children}
    </section>
  );
}

/** Frames adjacent settings rows or arranges independent fields in a responsive grid. */
export function SettingsGroup({
  layout = 'rows',
  className,
  ...props
}: SettingsGroupProps): ReactElement {
  return (
    <div
      {...props}
      className={cx('unica-settings-group', className)}
      data-unica-settings-group-layout={layout}
    />
  );
}
