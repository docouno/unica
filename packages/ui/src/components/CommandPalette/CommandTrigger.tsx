import type { ReactElement, ReactNode } from 'react';
import { cx } from '../../core/cx.js';
import { defineGlyph } from '../../core/glyph.js';
import { SearchGlyph } from '../../internal/glyphs/index.js';
import { Icon } from '../Icon/index.js';
import { Kbd, KbdGroup } from '../Kbd/index.js';
import { COMMAND_TRIGGER_SIZE, COMMAND_TRIGGER_WIDTH } from './consts.js';
import type { CommandTriggerProps } from './types.js';
import './command-palette.css';

const defaultSearchGlyph = /* @__PURE__ */ defineGlyph(SearchGlyph, 'native');

function isShortcutKeys(value: ReactNode | readonly string[]): value is readonly string[] {
  return Array.isArray(value) && value.every((part) => typeof part === 'string');
}

function renderShortcut(shortcut: ReactNode | readonly string[] | undefined): ReactNode {
  if (shortcut === undefined || shortcut === null || shortcut === false) {
    return null;
  }
  if (isShortcutKeys(shortcut)) {
    const keys = shortcut.filter((part) => part.length > 0);
    if (keys.length === 0) {
      return null;
    }
    if (keys.length === 1) {
      return <Kbd size="s">{keys[0]}</Kbd>;
    }
    return (
      <KbdGroup separator="" size="s">
        {keys.map((key, index) => (
          <Kbd key={`${key}-${index}`} size="s">
            {key}
          </Kbd>
        ))}
      </KbdGroup>
    );
  }
  if (typeof shortcut === 'string') {
    return shortcut.trim() ? <Kbd size="s">{shortcut}</Kbd> : null;
  }
  return shortcut;
}

function hasRenderablePlaceholder(placeholder: ReactNode): boolean {
  if (placeholder === undefined || placeholder === null || typeof placeholder === 'boolean') {
    return false;
  }
  if (typeof placeholder === 'string') {
    return placeholder.trim().length > 0;
  }
  return true;
}

/** Launches a command palette or workspace search from a toolbar or navigation rail. */
export function CommandTrigger({
  icon,
  placeholder,
  shortcut,
  size = 's',
  width = 'auto',
  disabled,
  className,
  'aria-keyshortcuts': ariaKeyshortcuts,
  ...props
}: CommandTriggerProps): ReactElement {
  const resolvedSize = Object.hasOwn(COMMAND_TRIGGER_SIZE, size) ? size : 's';
  const resolvedWidth = Object.hasOwn(COMMAND_TRIGGER_WIDTH, width) ? width : 'auto';
  const renderedShortcut = renderShortcut(shortcut);
  const showPlaceholder = hasRenderablePlaceholder(placeholder);

  return (
    <button
      {...props}
      aria-keyshortcuts={ariaKeyshortcuts}
      className={cx('unica-command-trigger', className)}
      data-unica-command-trigger-size={resolvedSize}
      data-unica-command-trigger-width={resolvedWidth}
      disabled={disabled}
      type="button"
    >
      <span aria-hidden="true" className="unica-command-trigger-icon">
        <Icon icon={icon ?? defaultSearchGlyph} size={resolvedSize} usage="slot" />
      </span>
      {showPlaceholder && (
        <span className="unica-command-trigger-label" dir="auto">
          {placeholder}
        </span>
      )}
      {renderedShortcut !== null && (
        <span
          aria-hidden={ariaKeyshortcuts ? true : undefined}
          className="unica-command-trigger-shortcut"
          dir="ltr"
        >
          {renderedShortcut}
        </span>
      )}
    </button>
  );
}
