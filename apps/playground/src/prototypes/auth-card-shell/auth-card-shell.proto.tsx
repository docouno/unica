import { Card, Text, Title } from '@docouno/unica';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import './auth-card-shell.css';

interface AuthCardShellProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly brand?: ReactNode;
  readonly footer?: ReactNode;
}

export function AuthCardShell({
  title,
  description,
  brand,
  footer,
  children,
  ...props
}: AuthCardShellProps) {
  return (
    <div
      {...props}
      className={['auth-card-shell-proto', props.className].filter(Boolean).join(' ')}
    >
      <Card className="auth-card-shell-proto-card">
        <header className="auth-card-shell-proto-header">
          {brand && <div className="auth-card-shell-proto-brand">{brand}</div>}
          <Title as="h1" size="heading-m">
            {title}
          </Title>
          {description && (
            <Text color="secondary" size="body-s">
              {description}
            </Text>
          )}
        </header>
        {children}
        {footer && <div className="auth-card-shell-proto-footer">{footer}</div>}
      </Card>
    </div>
  );
}
