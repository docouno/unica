import { useRef } from 'react';
import type { KeyboardEvent, MouseEvent, ReactElement } from 'react';
import { afterDispatch } from '../../core/activation.js';
import { secureRel } from '../../core/anchor.js';
import { CheckGlyph } from '../../internal/glyphs/index.js';
import { DocumentGlyph, PinGlyph } from '../../internal/glyphs/documents.js';
import { isSameContextClick } from '../../internal/navigation/links.js';
import { useClippedLabel } from '../../core/useClippedLabel.js';
import { Tooltip } from '../Tooltip/Tooltip.js';
import type { DocumentTabItem, DocumentTabsMessages } from './types.js';

interface DestinationProps {
  item: DocumentTabItem;
  messages: DocumentTabsMessages;
  current: boolean;
  choices?: boolean;
  onSelect: (value: string) => void;
  onClose?: ((origin: HTMLElement, value: string) => void) | undefined;
}

export function DocumentDestination({
  item,
  messages,
  current,
  choices,
  onSelect,
  onClose,
}: DestinationProps): ReactElement {
  const label = useRef<HTMLSpanElement>(null);
  const clipped = useClippedLabel(
    label,
    item.label,
    choices || item.pinned ? undefined : item.label,
  );
  const name = [item.label, item.pinned && messages.pinned, item.dirty && messages.dirty]
    .filter(Boolean)
    .join(', ');
  const attrs = {
    className: choices ? 'unica-document-tabs-choice' : 'unica-document-tabs-destination',
    'aria-label': name,
    'aria-current': current ? ('page' as const) : undefined,
  };
  const contents = (
    <>
      {item.pinned ? <PinGlyph /> : !choices && <DocumentGlyph />}
      <span className="unica-document-tabs-label" dir="auto" ref={label}>
        {item.label}
      </span>
      {item.dirty && <span className="unica-document-tabs-dirty" aria-hidden="true" />}
      {choices && current && <CheckGlyph />}
    </>
  );

  function followLink(event: MouseEvent<HTMLAnchorElement>): void {
    const { nativeEvent, currentTarget: anchor } = event;
    if (!isSameContextClick(nativeEvent, anchor)) {
      return;
    }
    afterDispatch(nativeEvent, anchor, () => {
      if (anchor.isConnected && !nativeEvent.defaultPrevented) {
        onSelect(item.value);
      }
    });
  }

  function deleteDocument(event: KeyboardEvent<HTMLButtonElement>): void {
    if (
      onClose &&
      event.key === 'Delete' &&
      !event.defaultPrevented &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing &&
      !event.repeat
    ) {
      event.preventDefault();
      onClose(event.currentTarget, item.value);
    }
  }

  const destination =
    item.href !== undefined ? (
      <a
        {...attrs}
        href={item.href}
        target={item.target}
        rel={item.target?.toLowerCase() === '_blank' ? secureRel(item.rel) : item.rel}
        onClick={followLink}
      >
        {contents}
      </a>
    ) : (
      <button
        {...attrs}
        type="button"
        onKeyDown={deleteDocument}
        onClick={(event) => {
          if (!event.defaultPrevented) {
            onSelect(item.value);
          }
        }}
      >
        {contents}
      </button>
    );

  return choices ? (
    destination
  ) : (
    <Tooltip label={item.label} side="bottom" disabled={!item.pinned && !clipped}>
      {destination}
    </Tooltip>
  );
}
