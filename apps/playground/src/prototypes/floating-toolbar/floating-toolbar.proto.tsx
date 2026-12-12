import { Divider, IconButton } from '@docouno/unica';
import type { IconButtonProps } from '@docouno/unica';
import { Fragment, useState } from 'react';
import type { ComponentPropsWithoutRef, KeyboardEvent, ReactElement, Ref } from 'react';
import './floating-toolbar.css';

export interface FormattingAction {
  readonly id: string;
  readonly label: string;
  readonly icon: IconButtonProps['icon'];
  readonly pressed?: boolean;
  readonly separatorBefore?: boolean;
  readonly disabled?: boolean | undefined;
}

interface FloatingToolbarProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onBlur'> {
  readonly label: string;
  readonly actions: readonly FormattingAction[];
  readonly onAction?: ((id: string) => void) | undefined;
  readonly onExit?: (() => void) | undefined;
  readonly onEscape?: (() => void) | undefined;
  readonly panelRef?: Ref<HTMLDivElement> | undefined;
  readonly pinned?: boolean | undefined;
}

export function FloatingToolbar({
  label,
  actions,
  onAction,
  onExit,
  onEscape,
  panelRef,
  pinned = false,
  ...props
}: FloatingToolbarProps): ReactElement {
  const [rovingId, setRovingId] = useState<string | null>(null);
  const first = actions.find(({ disabled }) => !disabled)?.id;
  const entry = actions.some(({ id, disabled }) => id === rovingId && !disabled) ? rovingId : first;

  function navigate(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onEscape?.();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }

    event.preventDefault();
    const toolbar = event.currentTarget;
    const rtl = getComputedStyle(toolbar).direction === 'rtl';
    const direction = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
    const available = Array.from(
      toolbar.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    );
    const index = available.findIndex((button) => button === event.target);
    const next = available[index + direction];
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  return (
    <div
      {...props}
      ref={panelRef}
      className="floating-toolbar-proto unica-overlay-surface unica-scrollbar"
      role="toolbar"
      aria-label={label}
      data-surface="overlay"
      popover={pinned ? undefined : 'manual'}
      inert={pinned}
      onKeyDown={navigate}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) {
          setRovingId(null);
          onExit?.();
        }
      }}
    >
      {actions.map(({ id, icon, label: name, pressed, disabled, separatorBefore }, index) => (
        <Fragment key={id}>
          {separatorBefore && index > 0 && (
            <Divider orientation="vertical" className="floating-toolbar-proto-divider" />
          )}
          <IconButton
            size="s"
            variant="ghost"
            tone="neutral"
            aria-label={name}
            title={name}
            icon={icon}
            pressed={pressed}
            disabled={disabled}
            tabIndex={pinned || disabled || id !== entry ? -1 : 0}
            onFocus={() => setRovingId(id)}
            onPointerDown={(event) => {
              if (event.button === 0) {
                event.preventDefault();
              }
            }}
            onClick={() => onAction?.(id)}
          />
        </Fragment>
      ))}
    </div>
  );
}
