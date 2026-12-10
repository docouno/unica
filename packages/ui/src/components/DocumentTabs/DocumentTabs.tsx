import { useCallback, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { composedContains, getDeepActiveElement, getLiveView } from '../../core/dom.js';
import { defineGlyph } from '../../core/glyph.js';
import { mergeRefs } from '../../core/mergeRefs.js';
import { useUnicaMessages } from '../../core/messages.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';
import { CloseGlyph, IncreaseGlyph } from '../../internal/glyphs/index.js';
import { IconButton } from '../Button/IconButton.js';
import { DocumentDestination } from './DocumentDestination.js';
import { DocumentPicker } from './DocumentPicker.js';
import { defaultMessages, orderedDocuments } from './documents.js';
import type { DocumentTabsProps } from './types.js';
import { useDocumentCommands } from './useDocumentCommands.js';
import './document-tabs.css';

const closeIcon = /* @__PURE__ */ defineGlyph(CloseGlyph, 'native');
const addIcon = /* @__PURE__ */ defineGlyph(IncreaseGlyph, 'native');

/** Navigate open workspace documents and request creation or closure from their owner. */
export function DocumentTabs(props: DocumentTabsProps): ReactElement {
  const {
    items,
    messages: overrides,
    value,
    defaultValue,
    onValueChange,
    onAdd,
    onCloseRequest,
    className,
    ref,
    'aria-label': label,
    ...attributes
  } = props;
  const providerMessages = useUnicaMessages('documentTabs');
  const messages = {
    label: overrides?.label?.trim() || providerMessages?.label?.trim() || defaultMessages.label,
    add: overrides?.add?.trim() || providerMessages?.add?.trim() || defaultMessages.add,
    all: overrides?.all?.trim() || providerMessages?.all?.trim() || defaultMessages.all,
    pinned: overrides?.pinned?.trim() || providerMessages?.pinned?.trim() || defaultMessages.pinned,
    dirty: overrides?.dirty?.trim() || providerMessages?.dirty?.trim() || defaultMessages.dirty,
    close: overrides?.close ?? providerMessages?.close ?? defaultMessages.close,
  };
  const documents = useMemo(() => orderedDocuments(items), [items]);
  const root = useRef<HTMLElement>(null);
  const rootRef = useMemo(() => mergeRefs(root, ref), [ref]);
  const list = useRef<HTMLUListElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const all = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const create = useRef<HTMLButtonElement>(null);
  const [overflow, setOverflow] = useState(false);

  const reveal = useCallback((key: string | null, focus: boolean): void => {
    const row = Array.from(list.current?.children ?? []).find(
      (child) => child.getAttribute('data-unica-document-tabs-value') === key,
    );
    const rail = viewport.current;
    if (!row || !rail) {
      if (focus) {
        (create.current ?? root.current)?.focus({ preventScroll: true });
      }
      return;
    }
    if (focus) {
      row
        .querySelector<HTMLElement>('.unica-document-tabs-destination')
        ?.focus({ preventScroll: true });
    }
    const rect = row.getBoundingClientRect();
    const bounds = rail.getBoundingClientRect();
    const scale = bounds.width > 0 && rail.offsetWidth > 0 ? bounds.width / rail.offsetWidth : 1;
    const target =
      rect.width > bounds.width
        ? (row.querySelector('.unica-document-tabs-destination')?.getBoundingClientRect() ?? rect)
        : rect;
    if (target.left < bounds.left) {
      rail.scrollLeft += (target.left - bounds.left) / scale;
    } else if (target.right > bounds.right) {
      rail.scrollLeft += (target.right - bounds.right) / scale;
    }
  }, []);
  const { current, select, add, close } = useDocumentCommands(
    root,
    documents,
    { items, value, defaultValue, onValueChange, onAdd, onCloseRequest },
    (key) => reveal(key, true),
  );

  useIsoLayoutEffect(() => {
    const nav = root.current;
    const row = list.current;
    const view = nav && getLiveView(nav.ownerDocument);
    if (!nav || !row || !view) {
      return;
    }
    const measure = (): void => {
      const style = view.getComputedStyle(nav);
      // Calculate capacity without All. Counting its own width in the overflow
      // test would give shrinking and growing strips two different thresholds.
      let available =
        nav.clientWidth -
        (Number.parseFloat(style.paddingLeft) || 0) -
        (Number.parseFloat(style.paddingRight) || 0);
      if (create.current) {
        available -= create.current.offsetWidth + (Number.parseFloat(style.columnGap) || 0);
      }
      const needed = documents.length > 0 && row.offsetWidth > available;
      if (!needed && all.current) {
        const active = getDeepActiveElement(nav.ownerDocument);
        if (active === all.current || (panel.current && composedContains(panel.current, active))) {
          reveal(current, true);
        }
      }
      setOverflow(needed);
    };
    const observer = view.ResizeObserver ? new view.ResizeObserver(measure) : null;
    observer?.observe(nav);
    observer?.observe(row);
    if (create.current) {
      observer?.observe(create.current);
    }
    measure();
    return () => observer?.disconnect();
  }, [documents, current, onAdd, reveal]);

  useIsoLayoutEffect(() => {
    reveal(current, false);
  }, [current, reveal]);

  return (
    <nav
      {...attributes}
      aria-label={label?.trim() || messages.label}
      tabIndex={attributes.tabIndex ?? -1}
      ref={rootRef}
      className={cx('unica-document-tabs', className)}
    >
      <div ref={viewport} className="unica-document-tabs-scroll" hidden={documents.length === 0}>
        <ul ref={list} role="list" className="unica-document-tabs-list">
          {documents.map((item) => {
            const canClose = Boolean(onCloseRequest && !item.pinned);
            return (
              <li
                key={item.value}
                className="unica-document-tabs-item"
                data-unica-document-tabs-value={item.value}
                data-unica-document-tabs-current={dataFlag(item.value === current)}
                data-unica-document-tabs-pinned={dataFlag(item.pinned)}
              >
                <DocumentDestination
                  item={item}
                  current={item.value === current}
                  messages={messages}
                  onSelect={select}
                  onClose={canClose ? close : undefined}
                />
                {canClose && (
                  <IconButton
                    size="s"
                    variant="ghost"
                    icon={closeIcon}
                    className="unica-document-tabs-close"
                    aria-label={messages.close(item.label)}
                    onClick={(event) => close(event.currentTarget, item.value)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {overflow && (
        <DocumentPicker
          items={documents}
          messages={messages}
          current={current}
          panelRef={panel}
          triggerRef={all}
          onSelect={(key) => {
            select(key);
            reveal(key, true);
          }}
        />
      )}
      {onAdd && (
        <IconButton
          size="s"
          variant="ghost"
          icon={addIcon}
          className="unica-document-tabs-action"
          aria-label={messages.add}
          ref={create}
          onClick={(event) => add(event.currentTarget)}
        />
      )}
    </nav>
  );
}
