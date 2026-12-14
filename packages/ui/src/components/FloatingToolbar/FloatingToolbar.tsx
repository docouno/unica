import { Fragment, useState, useMemo } from 'react';
import type { ReactElement, KeyboardEvent } from 'react';
import { cx } from '../../core/cx.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { useEditorAnchor } from '../../internal/editor/anchor.js';
import { Divider } from '../Divider/index.js';
import { IconButton } from '../Button/index.js';
import type { FloatingToolbarProps } from './types.js';
import './floating-toolbar.css';

function revealFocus(toolbar: HTMLDivElement): void {
  const button = toolbar.querySelector('button:focus');
  if (!button) {
    return;
  }
  // Scroll the toolbar alone so the document selection stays in place.
  const area = toolbar.getBoundingClientRect();
  const zoom = toolbar.currentCSSZoom || area.width / toolbar.offsetWidth || 1;
  const item = button.getBoundingClientRect();
  // Keep the focus outline in the same inset as the two end commands.
  const pad = Number.parseFloat(getComputedStyle(toolbar).paddingInlineStart) || 0;
  const inset = Math.min(pad * zoom, Math.max(0, (toolbar.clientWidth * zoom - item.width) / 2));
  const edge = area.left + toolbar.clientLeft * zoom;
  const left = edge + inset;
  const right = edge + toolbar.clientWidth * zoom - inset;
  toolbar.scrollLeft += (Math.min(0, item.left - left) + Math.max(0, item.right - right)) / zoom;
}

/** A single tab stop for editing actions at a selection or in the document flow. */
export function FloatingToolbar({
  label,
  actions,
  onAction,
  onExit,
  onEscape,
  ref,
  anchor,
  open = true,
  className,
  onKeyDown,
  ...props
}: FloatingToolbarProps): ReactElement {
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const panelRef = useMemo(() => mergeRefs(setPanel, ref), [ref]);
  useEditorAnchor(panel, anchor, open, true, () => onExit?.());
  const [rovingId, setRovingId] = useState<string | null>(null);
  const first = actions.find(({ disabled }) => !disabled)?.id;
  const entry = actions.some(({ id, disabled }) => id === rovingId && !disabled) ? rovingId : first;

  useIsoLayoutEffect(() => {
    const view = panel?.ownerDocument.defaultView;
    if (!panel || !open || !view?.ResizeObserver) {
      return;
    }
    const observer = new view.ResizeObserver(() => revealFocus(panel));
    observer.observe(panel);
    return () => observer.disconnect();
  }, [open, panel]);

  function navigate(event: KeyboardEvent<HTMLDivElement>): void {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === 'Escape' && onEscape) {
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
    if (next) {
      next.focus({ preventScroll: true });
    } else {
      revealFocus(toolbar);
    }
  }

  return (
    <div
      {...props}
      ref={panelRef}
      className={cx('unica-floating-toolbar unica-overlay-surface unica-scrollbar', className)}
      role="toolbar"
      aria-label={label}
      data-surface="overlay"
      popover={anchor ? 'manual' : undefined}
      hidden={!open || props.hidden}
      onKeyDown={navigate}
      onPointerDown={(event) => {
        props.onPointerDown?.(event);
        // Preserve the selection across commands, gaps and native scrollbar drags.
        if (event.button === 0) {
          event.preventDefault();
        }
      }}
      onFocus={(event) => {
        props.onFocus?.(event);
        revealFocus(event.currentTarget);
      }}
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
            <Divider orientation="vertical" className="unica-floating-toolbar-divider" />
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
            tabIndex={disabled || id !== entry ? -1 : 0}
            onFocus={() => setRovingId(id)}
            onClick={() => onAction?.(id)}
          />
        </Fragment>
      ))}
    </div>
  );
}
