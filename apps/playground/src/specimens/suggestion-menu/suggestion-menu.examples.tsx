import {
  Button,
  FormField,
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Textarea,
} from '@docouno/unica';
import {
  ChatCenteredTextIcon,
  CodeBlockIcon,
  ImageSquareIcon,
  LinkSimpleIcon,
  ListBulletsIcon,
  TableIcon,
  UsersIcon,
} from '@phosphor-icons/react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  SuggestionMenu,
  SuggestionMenuPreview,
} from '../../prototypes/suggestion-menu/suggestion-menu.proto.js';
import type { Suggestion } from '../../prototypes/suggestion-menu/suggestion-menu.proto.js';
import { useSuggestionNavigation } from '../../prototypes/suggestion-menu/use-suggestion-navigation.js';
import type { PreviewProps } from '../../workbench/types.js';
import { textareaCaret } from './textarea-caret.js';
import './suggestion-menu.examples.css';

interface Candidate extends Suggestion {
  readonly insert: string;
}

const blocks: readonly Candidate[] = [
  {
    key: 'callout',
    label: 'Callout',
    icon: ChatCenteredTextIcon,
    description: 'Emphasize a note or decision',
    insert: '[Callout]',
  },
  {
    key: 'gallery',
    label: 'Image gallery',
    icon: ImageSquareIcon,
    description: 'Available in shared workspaces',
    insert: '[Gallery]',
    disabled: true,
  },
  {
    key: 'code',
    label: 'Code block',
    icon: CodeBlockIcon,
    description: 'Add a source listing',
    insert: '[Code block]',
  },
  {
    key: 'checklist',
    label: 'Checklist',
    icon: ListBulletsIcon,
    description: 'Track individual tasks',
    insert: '[Checklist]',
  },
  {
    key: 'table',
    label: 'Table',
    icon: TableIcon,
    description: 'Arrange data in rows',
    insert: '[Table]',
  },
  {
    key: 'link',
    label: 'Link preview',
    icon: LinkSimpleIcon,
    description: 'Reference another document',
    insert: '[Link preview]',
  },
];

const teams: readonly Candidate[] = [
  {
    key: 'editorial',
    label: 'Editorial',
    icon: UsersIcon,
    description: 'Writing and review',
    insert: '@Editorial',
  },
  {
    key: 'design',
    label: 'Design operations',
    icon: UsersIcon,
    description: 'Shared design resources',
    insert: '@Design operations',
  },
  {
    key: 'support',
    label: 'Support',
    icon: UsersIcon,
    description: 'Customer communications',
    insert: '@Support',
  },
];

type Trigger = '/' | '@';
type Delivery = 'ready' | 'unavailable' | 'empty' | 'refresh';

interface Query {
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly value: string;
}

function readQuery(editor: HTMLTextAreaElement, trigger: Trigger): Query | null {
  const { selectionStart, selectionEnd, value } = editor;
  if (selectionStart !== selectionEnd) {
    return null;
  }

  const match = /(?:^|\s)([/@])([^\s/@]*)$/u.exec(value.slice(0, selectionEnd));
  if (match?.[1] !== trigger || /^[^\s]/u.test(value.slice(selectionEnd))) {
    return null;
  }

  return {
    text: match[2] ?? '',
    start: match.index + match[0].indexOf(trigger),
    end: selectionEnd,
    value,
  };
}

function sameQuery(a: Query | null, b: Query | null): boolean {
  return (
    a === b || Boolean(a && b && a.start === b.start && a.end === b.end && a.value === b.value)
  );
}

function listLabel(trigger: Trigger): string {
  return trigger === '@' ? 'Team mentions' : 'Editor blocks';
}

interface EditorProps {
  readonly ctx?: PreviewProps['ctx'];
  readonly trigger?: Trigger;
  readonly delivery?: Delivery;
}

export function SuggestionEditor({
  ctx,
  trigger = '/',
  delivery = 'ready',
}: EditorProps): ReactElement {
  const [editor, setEditor] = useState<HTMLTextAreaElement | null>(null);
  const [query, setQuery] = useState<Query | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [receipt, setReceipt] = useState('');
  const mirror = useRef<HTMLDivElement>(null);
  const dismissedQuery = useRef<Query | null>(null);
  const composing = useRef(false);

  const candidates = trigger === '@' ? teams : blocks;
  const filtered = query
    ? candidates.filter(({ label }) => label.toLowerCase().includes(query.text.toLowerCase()))
    : [];
  const options =
    delivery === 'empty'
      ? []
      : delivery === 'unavailable'
        ? filtered.map((option) => ({ ...option, disabled: true }))
        : delivery === 'refresh' && refresh > 0
          ? refresh === 1
            ? [...filtered].reverse()
            : []
          : filtered;
  const open = query !== null;

  function dismiss(): void {
    dismissedQuery.current = query;
    setQuery(null);
  }

  function choose(key: string): void {
    if (!editor || !query || !sameQuery(query, readQuery(editor, trigger))) {
      return;
    }
    const candidate = candidates.find((option) => option.key === key);
    if (!candidate) {
      return;
    }

    editor.setRangeText(`${candidate.insert} `, query.start, query.end, 'end');
    editor.focus({ preventScroll: true });
    setQuery(null);
    setReceipt(`Inserted ${candidate.label}`);
    ctx?.action('onChoose')(key);
  }

  const navigation = useSuggestionNavigation({
    open,
    options,
    onChoose: choose,
    onDismiss: dismiss,
  });

  useLayoutEffect(() => {
    if (delivery !== 'refresh' || !query) {
      return;
    }
    const reorder = window.setTimeout(() => setRefresh(1), 2600);
    const empty = window.setTimeout(() => setRefresh(2), 6200);
    return () => {
      window.clearTimeout(reorder);
      window.clearTimeout(empty);
      setRefresh(0);
    };
  }, [delivery, query]);

  useLayoutEffect(() => {
    if (!editor) {
      return;
    }
    const refreshQuery = (): void => {
      if (editor.ownerDocument.activeElement !== editor || composing.current) {
        return;
      }
      const next = readQuery(editor, trigger);
      if (next && sameQuery(next, dismissedQuery.current)) {
        return;
      }
      if (next) {
        dismissedQuery.current = null;
      }
      setQuery((current) => (sameQuery(current, next) ? current : next));
    };
    const closeOnBlur = (): void => {
      composing.current = false;
      setQuery(null);
    };
    const startComposition = (): void => {
      composing.current = true;
    };
    const endComposition = (): void => {
      composing.current = false;
      refreshQuery();
    };
    // This is the editor's native command chain. Unhandled keys retain the textarea defaults.
    const handleKey = (event: KeyboardEvent): void => {
      if (!composing.current && navigation.handleKey(event)) {
        event.preventDefault();
      }
    };

    editor.addEventListener('keydown', handleKey);
    editor.addEventListener('input', refreshQuery);
    editor.addEventListener('focus', refreshQuery);
    editor.addEventListener('blur', closeOnBlur);
    editor.addEventListener('compositionstart', startComposition);
    editor.addEventListener('compositionend', endComposition);
    editor.ownerDocument.addEventListener('selectionchange', refreshQuery);
    return () => {
      editor.removeEventListener('keydown', handleKey);
      editor.removeEventListener('input', refreshQuery);
      editor.removeEventListener('focus', refreshQuery);
      editor.removeEventListener('blur', closeOnBlur);
      editor.removeEventListener('compositionstart', startComposition);
      editor.removeEventListener('compositionend', endComposition);
      editor.ownerDocument.removeEventListener('selectionchange', refreshQuery);
    };
  });

  return (
    <div {...ctx?.subject} className="suggestion-editor-example">
      <FormField
        label={trigger === '@' ? 'Review comment' : 'Section draft'}
        description={
          trigger === '@' ? 'Type @ to mention a team.' : 'Type / on a new line to insert a block.'
        }
      >
        <Textarea
          ref={setEditor}
          rows={4}
          resize="none"
          defaultValue={
            trigger === '@'
              ? 'Please review this draft with '
              : 'Publish the summary after review.\n'
          }
          aria-controls={open ? navigation.id : undefined}
          aria-activedescendant={
            navigation.activeKey ? navigation.optionId(navigation.activeKey) : undefined
          }
        />
      </FormField>
      <div className="suggestion-editor-example-measurement" aria-hidden="true">
        <div ref={mirror} className="suggestion-editor-example-mirror" />
      </div>
      <SuggestionMenu
        id={navigation.id}
        optionId={navigation.optionId}
        open={open}
        editor={editor}
        getAnchor={() => (editor && mirror.current ? textareaCaret(editor, mirror.current) : null)}
        onChoose={navigation.choose}
        onDismiss={dismiss}
        activeKey={navigation.activeKey}
        options={options}
        label={listLabel(trigger)}
        emptyMessage={trigger === '@' ? 'No matching teams' : 'No matching blocks'}
      />
      <span className="unica-visually-hidden" role="status">
        {receipt}
      </span>
      <FormField label="Follow-up">
        <Textarea rows={2} resize="none" />
      </FormField>
    </div>
  );
}

export function PinnedSuggestions({
  ctx,
  state,
  trigger,
}: {
  readonly ctx: PreviewProps['ctx'];
  readonly state: 'available' | 'empty' | 'unavailable';
  readonly trigger: Trigger;
}): ReactElement {
  const candidates = trigger === '@' ? teams : blocks;
  const options =
    state === 'empty'
      ? []
      : candidates
          .slice(0, 3)
          .map((option) => (state === 'unavailable' ? { ...option, disabled: true } : option));
  return (
    <div className="suggestion-editor-example">
      <SuggestionMenuPreview
        {...ctx.subject}
        options={options}
        activeKey={state === 'available' ? options[0]?.key : undefined}
        label={listLabel(trigger)}
        emptyMessage={trigger === '@' ? 'No matching teams' : 'No matching blocks'}
      />
    </div>
  );
}

export function SuggestionsInDialog({ ctx }: PreviewProps): ReactElement {
  return (
    <Modal>
      <ModalTrigger asChild>
        <Button type="button" variant="secondary" tone="neutral">
          Edit release note
        </Button>
      </ModalTrigger>
      <ModalContent width="s">
        <ModalHeader>
          <ModalTitle>Release note</ModalTitle>
          <ModalClose />
        </ModalHeader>
        <ModalBody>
          <SuggestionEditor ctx={ctx} />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
