import { Text, Title } from '@docouno/unica';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import './settings-section.css';

interface SettingsSectionProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  readonly title: ReactNode;
  readonly level?: 'h2' | 'h3' | 'h4';
  readonly description?: ReactNode;
  readonly action?: ReactNode;
}

export function SettingsSection({
  title,
  description,
  action,
  level = 'h2',
  children,
  className = '',
  ...props
}: SettingsSectionProps) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      {...props}
      className={`settings-section-proto ${className}`.trim()}
    >
      <header className="settings-section-proto-header">
        <div>
          <Title id={titleId} as={level} size="heading-s">
            {title}
          </Title>
          {description && (
            <Text color="secondary" size="body-s">
              {description}
            </Text>
          )}
        </div>
        {action && <div className="settings-section-proto-action">{action}</div>}
      </header>
      {children}
    </section>
  );
}

interface SettingsGroupProps extends ComponentPropsWithRef<'div'> {
  readonly layout?: 'rows' | 'fields';
}

export function SettingsGroup({ layout = 'rows', className = '', ...props }: SettingsGroupProps) {
  return (
    <div {...props} className={`settings-group-proto ${className}`.trim()} data-layout={layout} />
  );
}
