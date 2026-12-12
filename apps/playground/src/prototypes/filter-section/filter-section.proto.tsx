import { XIcon } from '@phosphor-icons/react/ssr';
import { IconButton } from '@docouno/unica';
import { useId, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import './filter-section.css';

interface SectionProps extends ComponentPropsWithoutRef<'section'> {
  title: string;
  children: ReactNode;
  clearLabel?: string;
  onClear?: (() => void) | undefined;
}

export function FilterSectionPreview({
  title,
  children,
  onClear,
  clearLabel = `Clear ${title} filters`,
  ...section
}: SectionProps) {
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const previousAction = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => {
    const action = previousAction.current;
    if (
      !onClear &&
      action &&
      !action.isConnected &&
      action.ownerDocument.activeElement === action.ownerDocument.body
    ) {
      heading.current?.focus({ preventScroll: true });
    }
    if (!onClear) {
      previousAction.current = null;
    }
  }, [onClear]);

  return (
    <section {...section} aria-labelledby={titleId} className="filter-section-preview">
      <header className="filter-section-preview-header">
        <h3 id={titleId} ref={heading} tabIndex={-1}>
          {title}
        </h3>
        <span className="filter-section-preview-action">
          <IconButton
            icon={XIcon}
            key={onClear ? 'clear' : 'reserve'}
            size="s"
            variant="ghost"
            tone="neutral"
            style={onClear ? undefined : { visibility: 'hidden' }}
            aria-label={clearLabel}
            title={clearLabel}
            disabled={!onClear}
            onFocus={(event) => {
              previousAction.current = event.currentTarget;
            }}
            onBlur={(event) => {
              if (event.relatedTarget) {
                previousAction.current = null;
              }
            }}
            onClick={(event) => {
              previousAction.current = event.detail === 0 ? event.currentTarget : null;
              onClear?.();
            }}
          />
        </span>
      </header>
      {children}
    </section>
  );
}
