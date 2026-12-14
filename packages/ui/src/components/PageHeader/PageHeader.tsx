import type { ReactElement } from 'react';
import { cx } from '../../core/cx.js';
import { hasSlotContent } from '../../internal/hasSlotContent.js';
import { Text } from '../Text/index.js';
import { Title } from '../Title/index.js';
import type { PageHeaderProps } from './types.js';
import './page-header.css';

/** Introduces page content with a heading, supporting details and trailing actions. */
export function PageHeader({
  title,
  level = 'h1',
  eyebrow,
  mark,
  status,
  description,
  meta,
  actions,
  className,
  ...props
}: PageHeaderProps): ReactElement {
  return (
    <header {...props} className={cx('unica-page-header', className)}>
      <div className="unica-page-header-copy">
        {hasSlotContent(eyebrow) && (
          <Text as="div" size="caption-l" color="secondary" weight="semibold">
            {eyebrow}
          </Text>
        )}
        <div className="unica-page-header-title">
          {hasSlotContent(mark) && (
            <span className="unica-page-header-mark" aria-hidden="true" inert>
              {mark}
            </span>
          )}
          <Title as={level} size="heading-l" className="unica-page-header-heading">
            {title}
          </Title>
          {status}
        </div>
        {hasSlotContent(description) && (
          <Text as="div" size="body-s" color="secondary">
            {description}
          </Text>
        )}
        {hasSlotContent(meta) && <div className="unica-page-header-meta">{meta}</div>}
      </div>
      {hasSlotContent(actions) && <div className="unica-page-header-actions">{actions}</div>}
    </header>
  );
}
