import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { Card } from '../Card/index.js';
import { Text } from '../Text/index.js';
import { Title } from '../Title/index.js';
import type { AuthCardShellProps } from './types.js';
import './auth-card-shell.css';

/** Centers an access form or message and lets tall content extend the page. */
export function AuthCardShell({
  title,
  brand,
  description,
  children,
  footer,
  className,
  ...props
}: AuthCardShellProps): ReactElement {
  return (
    <div {...props} className={cx('unica-auth-card-shell', className)}>
      <Card className="unica-auth-card-shell-card">
        <header className="unica-auth-card-shell-header">
          {hasSlotContent(brand) && <div className="unica-auth-card-shell-brand">{brand}</div>}
          <Title as="h1" size="heading-m">
            {title}
          </Title>
          {hasSlotContent(description) && (
            <Text as="div" color="secondary" size="body-s">
              {description}
            </Text>
          )}
        </header>
        {children}
        {hasSlotContent(footer) && <div className="unica-auth-card-shell-footer">{footer}</div>}
      </Card>
    </div>
  );
}
