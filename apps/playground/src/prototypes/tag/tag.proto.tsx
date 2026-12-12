import { Link } from '@docouno/unica';
import { XIcon } from '@phosphor-icons/react/ssr';
import type { ReactElement, Ref } from 'react';
import { blockRepeatedActivation } from './repeat-activation.js';
import './tag.css';

interface LinkedTagProps {
  label: string;
  href: string;
  anchor?: ReactElement | undefined;
  removeLabel?: string;
  removeRef?: Ref<HTMLButtonElement>;
  onRemove?: () => void;
  removalDisabled?: boolean;
}

export function LinkedTagPreview({
  label,
  href,
  anchor,
  removeLabel = `Remove ${label}`,
  removeRef,
  onRemove,
  removalDisabled,
}: LinkedTagProps) {
  const text = <bdi>{label}</bdi>;
  return (
    <span className="linked-tag-preview" data-unica-mark-status="neutral">
      {anchor ? (
        <Link asChild tone="inherit" underline="hover" className="linked-tag-preview-anchor">
          {anchor}
        </Link>
      ) : (
        <Link href={href} tone="inherit" underline="hover" className="linked-tag-preview-anchor">
          {text}
        </Link>
      )}
      {onRemove && (
        <button
          ref={removeRef}
          type="button"
          className="linked-tag-preview-remove"
          aria-label={removeLabel}
          disabled={removalDisabled}
          onClick={onRemove}
          onKeyDown={blockRepeatedActivation}
        >
          <span>
            <XIcon size={12} aria-hidden="true" />
          </span>
        </button>
      )}
    </span>
  );
}
