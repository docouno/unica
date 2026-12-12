import { Input } from '@docouno/unica';
import { PencilSimpleIcon } from '@phosphor-icons/react/ssr';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import './inline-field.css';

interface InlineFieldProps {
  id?: string;
  label: string;
  labelledBy?: string;
  describedBy?: string | undefined;
  value: string;
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
  onCommit: (value: string) => void;
  'data-wb-subject'?: '';
}

export function InlineFieldPreview({
  id,
  label,
  labelledBy,
  describedBy,
  value,
  placeholder = 'Add value',
  readOnly,
  disabled,
  onCommit,
  ...subject
}: InlineFieldProps) {
  const valueId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const source = useRef<string | null>(null);
  const returnFocus = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);

  const editing = draft !== null;

  function finish(commit: boolean, restore: boolean) {
    if (source.current === null) {
      return;
    }
    source.current = null;
    returnFocus.current = restore;
    setDraft(null);
    if (commit && draft !== null && draft !== value) {
      onCommit(draft);
    }
  }

  useLayoutEffect(() => {
    if (draft !== null && (value !== source.current || readOnly || disabled)) {
      finish(false, input.current?.ownerDocument.activeElement === input.current);
    } else if (draft === null && returnFocus.current) {
      returnFocus.current = false;
      button.current?.focus();
    }
  });

  useLayoutEffect(() => {
    const field = input.current;
    if (field) {
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    }
  }, [editing]);

  return (
    <div {...subject} className="inline-field-preview">
      {draft !== null ? (
        <Input
          ref={input}
          id={id}
          size="s"
          variant="ghost"
          width="auto"
          placeholder={placeholder}
          value={draft}
          aria-label={labelledBy ? undefined : label}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => finish(true, false)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') {
              return;
            }
            event.stopPropagation();
            if (event.nativeEvent.isComposing || event.keyCode === 229) {
              return;
            }
            event.preventDefault();
            if (!event.repeat) {
              finish(event.key === 'Enter', true);
            }
          }}
        />
      ) : readOnly ? (
        <span id={id} className="inline-field-preview-read" aria-describedby={describedBy}>
          {value || <span className="inline-field-preview-placeholder">No value</span>}
        </span>
      ) : (
        <button
          id={id}
          ref={button}
          type="button"
          className="inline-field-preview-trigger"
          aria-label={labelledBy ? undefined : `${label}: ${value || 'No value'}`}
          aria-labelledby={labelledBy ? `${labelledBy} ${valueId}` : undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onKeyDown={(event) => {
            if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault();
            }
          }}
          onClick={() => {
            source.current = value;
            setDraft(value);
          }}
        >
          <span
            id={valueId}
            dir="auto"
            className={value ? undefined : 'inline-field-preview-placeholder'}
          >
            {value || placeholder}
          </span>
          <PencilSimpleIcon aria-hidden="true" size="1em" />
        </button>
      )}
    </div>
  );
}
