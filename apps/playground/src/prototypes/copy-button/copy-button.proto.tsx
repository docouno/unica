import { Button, IconButton } from '@docouno/unica';
import { CopyIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';
import './copy-button.css';

type CopyPhase = 'idle' | 'pending' | 'success' | 'error';

interface CopyMessages {
  readonly pending: string;
  readonly success: string;
  readonly error: string;
}

interface CopyButtonDisplayProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  readonly label?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly compact?: boolean | undefined;
  readonly messages?: Partial<CopyMessages> | undefined;
}

interface CopyButtonProps extends CopyButtonDisplayProps {
  readonly text: string;
  readonly writeText?: ((text: string) => Promise<void>) | undefined;
}

interface CopyAttempt {
  readonly phase: CopyPhase;
  readonly token?: symbol;
}

const idle: CopyAttempt = { phase: 'idle' };

const defaultMessages: CopyMessages = {
  pending: 'Copying…',
  success: 'Copied',
  error: 'Copy failed',
};

async function writeToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

function CopyControl({
  label,
  disabled,
  compact = false,
  messages,
  phase,
  onActivate,
  className,
  ...props
}: CopyButtonDisplayProps & {
  readonly phase: CopyPhase;
  readonly onActivate?: (() => void) | undefined;
}): ReactElement {
  const button = {
    type: 'button' as const,
    tone: 'neutral' as const,
    disabled,
    loading: phase === 'pending',
    onClick: onActivate,
  };
  const name = label?.trim() ? label : 'Copy';
  const message = phase === 'idle' ? '' : (messages?.[phase] ?? defaultMessages[phase]);

  return (
    <span
      {...props}
      className={className ? `copy-button-proto ${className}` : 'copy-button-proto'}
      data-compact={compact || undefined}
    >
      {compact ? (
        <IconButton {...button} size="s" variant="ghost" icon={CopyIcon} aria-label={name} />
      ) : (
        <Button {...button} variant="secondary" iconLeft={CopyIcon}>
          {name}
        </Button>
      )}
      <span
        className="copy-button-feedback-proto"
        role="status"
        aria-atomic="true"
        data-phase={phase}
      >
        {message && <bdi>{message}</bdi>}
      </span>
    </span>
  );
}

export function CopyButton({
  text,
  writeText = writeToClipboard,
  ...props
}: CopyButtonProps): ReactElement {
  const [source, setSource] = useState(text);
  const [attempt, setAttempt] = useState(idle);
  if (source !== text) {
    setSource(text);
    setAttempt(idle);
  }

  function copy(): void {
    const token = Symbol();
    setAttempt({ phase: 'pending', token });

    function finish(phase: 'success' | 'error'): void {
      setAttempt((current) => (current.token === token ? { phase } : current));
    }

    try {
      writeText(text).then(
        () => finish('success'),
        () => finish('error'),
      );
    } catch {
      finish('error');
    }
  }

  return <CopyControl {...props} phase={attempt.phase} onActivate={copy} />;
}

export function CopyButtonPreview({
  phase,
  ...props
}: CopyButtonDisplayProps & { readonly phase: CopyPhase }): ReactElement {
  return <CopyControl {...props} phase={phase} inert />;
}
