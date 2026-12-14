import { useId, useRef } from 'react';
import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { cx } from '../../core/cx.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CloseGlyph } from '../../internal/glyphs/index.js';
import { IconButton } from '../Button/index.js';
import { Tooltip } from '../Tooltip/index.js';
import './filter-section.css';

export interface FilterSectionProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  readonly title: string;
  readonly children: ReactNode;
  readonly clearLabel?: string | undefined;
  readonly onClear?: (() => void) | undefined;
}

/** Keep a fixed home for the clear action, even while the section is empty. */
export function FilterSection({
  title,
  clearLabel = 'Clear ' + title + ' filters',
  onClear,
  className,
  children,
  ...root
}: FilterSectionProps): ReactElement {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = useRef<HTMLButtonElement | null>(null);
  useIsoLayoutEffect(() => {
    const button = pending.current;
    if (onClear || !button) {
      return;
    }
    pending.current = null;
    if (!button.isConnected && button.ownerDocument.activeElement === button.ownerDocument.body) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [onClear]);

  return (
    <section aria-labelledby={id} {...root} className={cx('unica-filter-section', className)}>
      <header className="unica-filter-section-header">
        <h3 id={id} ref={heading} tabIndex={-1}>
          {title}
        </h3>
        <span className="unica-filter-section-action">
          {onClear && (
            <Tooltip label={clearLabel}>
              <IconButton
                type="button"
                icon={CloseGlyph}
                size="s"
                tone="neutral"
                variant="ghost"
                aria-label={clearLabel}
                onKeyDown={(e) => {
                  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                  }
                }}
                onBlur={() => {
                  pending.current = null;
                }}
                onClick={(e) => {
                  pending.current = e.detail === 0 ? e.currentTarget : null;
                  onClear();
                }}
              />
            </Tooltip>
          )}
        </span>
      </header>
      {children}
    </section>
  );
}
