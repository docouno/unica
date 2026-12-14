import { useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { defineGlyph } from '../../core/glyph.js';
import { mergeFamilyMessages, useUnicaMessages } from '../../core/messages.js';
import type { CopyButtonMessages } from '../../core/messages.js';
import { Button, IconButton } from '../Button/index.js';
import type { CopyButtonProps } from './types.js';
import './copy-button.css';

const defaults: CopyButtonMessages = {
  label: 'Copy',
  pending: 'Copying…',
  success: 'Copied',
  error: 'Copy failed',
};
const copyIcon = /* @__PURE__ */ defineGlyph((props) => (
  <svg {...props} viewBox="0 0 256 256" fill="currentColor">
    <path d="M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z" />
  </svg>
));
type Attempt = {
  readonly source: string;
  readonly phase: 'idle' | 'pending' | 'success' | 'error';
};

function writeClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

/** Copy one exact string with a named action and polite local feedback. */
export function CopyButton({
  text,
  writeText = writeClipboard,
  ref,
  compact = false,
  label,
  disabled,
  className,
  messages,
  ...props
}: CopyButtonProps): ReactElement {
  const phrases = mergeFamilyMessages(defaults, useUnicaMessages('copyButton'), messages);
  const [attempt, setAttempt] = useState<Attempt>({ source: text, phase: 'idle' });
  if (attempt.source !== text) {
    setAttempt({ source: text, phase: 'idle' });
  }
  function copy(): void {
    if (disabled || attempt.phase === 'pending') {
      return;
    }
    const pending: Attempt = { source: text, phase: 'pending' };
    setAttempt(pending);
    function finish(phase: 'success' | 'error'): void {
      setAttempt((current) => (current === pending ? { source: text, phase } : current));
    }
    try {
      writeText(text).then(
        () => finish('success'),
        () => finish('error'),
      );
    } catch {
      // Let the pending announcement commit even if the clipboard is unavailable.
      queueMicrotask(() => finish('error'));
    }
  }
  const { phase } = attempt;
  const name = label?.trim() ? label : phrases.label;
  const button = {
    ref,
    type: 'button' as const,
    tone: 'neutral' as const,
    loading: phase === 'pending',
    disabled,
    onClick: copy,
  };
  return (
    <span
      {...props}
      className={cx('unica-copy-button', className)}
      data-unica-copy-button-compact={dataFlag(compact)}
    >
      {compact ? (
        <IconButton {...button} size="s" variant="ghost" icon={copyIcon} aria-label={name} />
      ) : (
        <Button {...button} variant="secondary" iconLeft={copyIcon}>
          {name}
        </Button>
      )}
      <span
        className="unica-copy-button-feedback"
        role="status"
        aria-atomic="true"
        data-unica-copy-button-phase={phase}
      >
        {phase !== 'idle' && <bdi>{phrases[phase]}</bdi>}
      </span>
    </span>
  );
}
