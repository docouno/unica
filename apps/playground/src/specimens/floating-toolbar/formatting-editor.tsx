import { Kbd, Text } from '@docouno/unica';
import { EraserIcon, TextBIcon, TextItalicIcon, TextUnderlineIcon } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { useEditorPopover } from '../../prototypes/editor-anchor/editor-anchor.js';
import { FloatingToolbar } from '../../prototypes/floating-toolbar/floating-toolbar.proto.js';
import type { FormattingAction } from '../../prototypes/floating-toolbar/floating-toolbar.proto.js';
import './formatting-editor.css';

interface EditorProps {
  readonly subject?: Readonly<Record<string, string>> | undefined;
  readonly label?: string | undefined;
  readonly initialBold?: boolean | undefined;
  readonly disableItalic?: boolean | undefined;
  readonly passage?: string | undefined;
}

interface SelectionTarget {
  readonly range: Range;
  readonly reversed: boolean;
  readonly html: string;
  readonly pressed: Readonly<Record<string, boolean>>;
}

const defaultPassage = 'the original receipt';
const commands = [
  { id: 'bold', label: 'Bold', icon: TextBIcon },
  { id: 'italic', label: 'Italic', icon: TextItalicIcon },
  { id: 'underline', label: 'Underline', icon: TextUnderlineIcon },
] as const;

function toolbarActions(
  pressed: Readonly<Record<string, boolean>>,
  disableItalic: boolean,
): FormattingAction[] {
  const toggles = commands.map((action) => ({
    ...action,
    pressed: pressed[action.id] ?? false,
    disabled: action.id === 'italic' && disableItalic,
  }));
  return [
    ...toggles,
    { id: 'removeFormat', label: 'Clear formatting', icon: EraserIcon, separatorBefore: true },
  ];
}

function readTarget(editor: HTMLDivElement): SelectionTarget | null {
  const document = editor.ownerDocument;
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    return null;
  }
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.commonAncestorContainer)) {
    return null;
  }

  return {
    range: range.cloneRange(),
    reversed:
      selection.anchorNode !== range.startContainer || selection.anchorOffset !== range.startOffset,
    html: editor.innerHTML,
    pressed: Object.fromEntries(commands.map(({ id }) => [id, document.queryCommandState(id)])),
  };
}

function sameTarget(a: SelectionTarget, b: SelectionTarget | null): boolean {
  return (
    a.html === b?.html &&
    a.reversed === b.reversed &&
    a.range.startContainer === b.range.startContainer &&
    a.range.startOffset === b.range.startOffset &&
    a.range.endContainer === b.range.endContainer &&
    a.range.endOffset === b.range.endOffset
  );
}

function isCurrent(editor: HTMLDivElement, target: SelectionTarget): boolean {
  return (
    editor.isConnected &&
    editor.innerHTML === target.html &&
    editor.contains(target.range.commonAncestorContainer)
  );
}

function restoreSelection(editor: HTMLDivElement, target: SelectionTarget): void {
  editor.focus({ preventScroll: true });
  const { startContainer, startOffset, endContainer, endOffset } = target.range;
  const selection = editor.ownerDocument.getSelection();
  if (target.reversed) {
    selection?.setBaseAndExtent(endContainer, endOffset, startContainer, startOffset);
  } else {
    selection?.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset);
  }
}

export function FormattingEditor({
  subject,
  label = 'Draft text',
  initialBold = false,
  disableItalic = false,
  passage = defaultPassage,
}: EditorProps): ReactElement {
  const hint = useId();
  const [editor, setEditor] = useState<HTMLDivElement | null>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [target, setTarget] = useState<SelectionTarget | null>(null);
  const active = useRef<SelectionTarget | null>(null);
  const dismissed = useRef<SelectionTarget | null>(null);
  const enterPanel = useRef(false);

  const close = useCallback(
    (restore = false): void => {
      const current = active.current;
      active.current = null;
      enterPanel.current = false;
      dismissed.current = current ?? dismissed.current;
      setTarget(null);
      if (restore && editor && current && isCurrent(editor, current)) {
        restoreSelection(editor, current);
      }
    },
    [editor],
  );

  function accept(next: SelectionTarget): void {
    dismissed.current = null;
    active.current = next;
    setTarget(next);
  }

  function getAnchor(): DOMRectReadOnly | null {
    if (!editor || !target || !isCurrent(editor, target)) {
      return null;
    }
    // Use the nearest visible line at the beginning of a multiline selection.
    return (
      Array.from(target.range.getClientRects()).find(
        ({ width, height }) => width > 0 && height > 0,
      ) ?? null
    );
  }

  useEditorPopover({
    floating: panel,
    anchor: editor,
    getAnchor,
    open: Boolean(target),
    placement: 'above',
    align: 'center',
    onUnavailable: close,
  });

  useEffect(() => {
    if (!editor) {
      return;
    }
    const document = editor.ownerDocument;
    function update(): void {
      if (!editor || document.activeElement !== editor) {
        return;
      }
      const next = readTarget(editor);
      if (!next) {
        if (active.current) {
          close();
        }
        dismissed.current = null;
        return;
      }
      if (!sameTarget(next, dismissed.current) && !sameTarget(next, active.current)) {
        accept(next);
      }
    }
    document.addEventListener('selectionchange', update);
    return () => document.removeEventListener('selectionchange', update);
  }, [close, editor]);

  useEffect(() => {
    if (!editor || !target) {
      return;
    }
    const document = editor.ownerDocument;
    function outside(event: PointerEvent): void {
      if (
        event.target instanceof Node &&
        !editor?.contains(event.target) &&
        !panel?.contains(event.target)
      ) {
        close();
      }
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [close, editor, panel, target]);

  useLayoutEffect(() => {
    if (enterPanel.current && panel?.matches(':popover-open')) {
      panel
        .querySelector<HTMLButtonElement>('button[tabindex="0"]')
        ?.focus({ preventScroll: true });
      enterPanel.current = false;
    }
  });

  function useToolbar(event: KeyboardEvent<HTMLDivElement>): void {
    if (
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    if (event.key === 'Escape' && active.current) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
    if (event.key === 'F8') {
      const next = readTarget(event.currentTarget);
      if (!next) {
        return;
      }
      event.preventDefault();
      enterPanel.current = true;
      accept(next);
    }
  }

  function apply(id: string): void {
    const current = active.current;
    if (!editor || !current || !isCurrent(editor, current)) {
      close();
      return;
    }
    close(true);
    editor.ownerDocument.execCommand(id);
    dismissed.current = readTarget(editor);
  }

  return (
    <div className="formatting-editor-study">
      <div
        ref={setEditor}
        className="formatting-editor-field"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label={label}
        aria-describedby={hint}
        aria-multiline="true"
        aria-keyshortcuts="F8"
        dir="auto"
        onKeyDown={useToolbar}
        onBlur={({ relatedTarget }) => {
          if (!panel?.contains(relatedTarget)) {
            close();
          }
        }}
      >
        Keep {initialBold ? <strong>{passage}</strong> : passage} with the export.
      </div>
      <FloatingToolbar
        {...subject}
        label="Text formatting"
        actions={toolbarActions(target?.pressed ?? {}, disableItalic)}
        panelRef={setPanel}
        onAction={apply}
        onEscape={() => close(true)}
        onExit={close}
      />
      <Text id={hint} size="caption-l" color="secondary">
        <bdi>
          Select text and press <Kbd>F8</Kbd> to focus formatting.
        </bdi>
      </Text>
    </div>
  );
}

export function PinnedFormatting({
  subject,
  initialBold = false,
  disableItalic = false,
}: EditorProps): ReactElement {
  return (
    <div className="formatting-editor-pinned">
      <FloatingToolbar
        {...subject}
        label="Text formatting"
        actions={toolbarActions({ bold: initialBold }, disableItalic)}
        pinned
      />
      <div className="formatting-editor-field" dir="auto">
        Keep <mark>{initialBold ? <strong>{defaultPassage}</strong> : defaultPassage}</mark> with
        the export.
      </div>
    </div>
  );
}
