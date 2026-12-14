import { IconButton } from '@docouno/unica';
import { ArrowUpIcon, StopIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref, UIEventHandler } from 'react';
import './chat.css';

export function ChatTranscript({
  children,
  ref,
  onScroll,
}: {
  children: ReactNode;
  ref?: Ref<HTMLOListElement>;
  onScroll?: UIEventHandler<HTMLOListElement>;
}): ReactElement {
  return (
    <ol
      onScroll={onScroll}
      ref={ref}
      className="chat-transcript unica-scrollbar"
      aria-label="Messages"
    >
      {children}
    </ol>
  );
}

export function ChatMessage({
  author,
  time,
  marker,
  outgoing = false,
  children,
}: {
  author: string;
  time: string;
  marker?: ReactNode;
  outgoing?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <li className="chat-message" data-outgoing={outgoing}>
      {marker && <span className="chat-marker">{marker}</span>}
      <div className="chat-turn">
        <div className="chat-byline">
          <strong>{author}</strong>
          <span>{time}</span>
        </div>
        <div className="chat-body">
          {typeof children === 'string' ? <div dir="auto">{children}</div> : children}
        </div>
      </div>
    </li>
  );
}

export function ChatComposer({
  attachments,
  tools,
  placeholder = 'Write a message…',
  hasAttachment = false,
  onFiles,
  onStop,
  onSend,
  ...attributes
}: {
  attachments?: ReactNode;
  tools: ReactNode;
  onFiles: (files: readonly File[]) => void;
  onStop?: (() => void) | undefined;
  placeholder?: string;
  hasAttachment?: boolean;
  'data-wb-form'?: '';
  onSend: (text: string) => void;
}): ReactElement {
  const [draft, setDraft] = useState('');
  const editor = useRef<HTMLTextAreaElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const canSend = !onStop && (Boolean(draft.trim()) || hasAttachment);
  const send = (
    <IconButton
      type={onStop ? 'button' : 'submit'}
      onClick={
        onStop
          ? (event) => {
              event.preventDefault();
              onStop();
            }
          : undefined
      }
      size="s"
      tone="accent"
      variant="primary"
      icon={onStop ? StopIcon : ArrowUpIcon}
      aria-label={onStop ? 'Stop response' : 'Send message'}
      disabled={!onStop && !canSend}
    />
  );
  return (
    <form
      {...attributes}
      className="chat-composer"
      data-dragging={dragging || undefined}
      onDragEnter={(event) => {
        if (event.dataTransfer.types.includes('Files')) {
          event.preventDefault();
          dragDepth.current++;
          setDragging(true);
        }
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('Files')) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        if (!event.dataTransfer.types.includes('Files')) {
          return;
        }
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        onFiles(Array.from(event.dataTransfer.files));
        editor.current?.focus();
      }}
      aria-label="Message composer"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSend) {
          return;
        }
        onSend(draft.trim());
        setDraft('');
        editor.current?.focus();
      }}
    >
      {attachments && <div className="chat-attachment-tray unica-scrollbar">{attachments}</div>}
      <div
        className="chat-compose-field"
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.currentTarget.contains(event.target) &&
            !event.target.closest('button, textarea, input, [role="menu"], a, label')
          ) {
            editor.current?.focus();
          }
        }}
      >
        {dragging && (
          <div className="chat-drop-hint">
            <UploadSimpleIcon />
            Drop files to add
          </div>
        )}
        <div className="chat-editor">
          <span className="chat-editor-measure" aria-hidden="true" dir="auto">
            {draft}
            {'\u200b'}
          </span>
          <textarea
            className="chat-editor-input"
            ref={editor}
            rows={1}
            name="message"
            dir="auto"
            aria-label="Message"
            placeholder={placeholder}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                (event.metaKey || event.ctrlKey) &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                if (canSend) {
                  event.currentTarget.form?.requestSubmit();
                }
              }
            }}
          />
        </div>
        <div className="chat-composer-footer">
          <div className="chat-tools">{tools}</div>
          {send}
        </div>
      </div>
    </form>
  );
}
