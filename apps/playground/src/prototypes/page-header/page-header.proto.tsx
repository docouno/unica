import { Text, Title } from '@docouno/unica';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import './page-header.css';

interface PageHeaderProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> {
  readonly title: ReactNode;
  readonly level?: 'h1' | 'h2' | 'h3';
  readonly eyebrow?: ReactNode;
  readonly description?: ReactNode;
  readonly mark?: ReactNode;
  readonly status?: ReactNode;
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
}

export function PageHeader({
  title,
  level = 'h1',
  eyebrow,
  description,
  mark,
  status,
  meta,
  actions,
  ...props
}: PageHeaderProps) {
  return (
    <header {...props} className={['page-header-proto', props.className].filter(Boolean).join(' ')}>
      <div className="page-header-proto-copy">
        {eyebrow && (
          <Text size="caption-l" color="secondary" weight="semibold">
            {eyebrow}
          </Text>
        )}
        <div className="page-header-proto-title">
          {mark && <span aria-hidden="true">{mark}</span>}
          <Title className="page-header-proto-heading" as={level} size="heading-l">
            {title}
          </Title>
          {status}
        </div>
        {description && (
          <Text size="body-s" color="secondary">
            {description}
          </Text>
        )}
        {meta && <div className="page-header-proto-meta">{meta}</div>}
      </div>
      {actions && <div className="page-header-proto-actions">{actions}</div>}
    </header>
  );
}
