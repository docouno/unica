import { useCallback, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Autocomplete, Button, Flex, FormField, Stack } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import { useDemoPickerLookup } from '../shared/picker-lookup.js';
import { titles } from './document-titles.js';

const defaultTitle = 'recent';

function recentDrafts(query: string, retry: number) {
  const term = query.trim().toLowerCase();
  if (term === 'release') {
    return { options: titles.filter((option) => option.value === 'review'), delay: 1200 };
  }
  if (term === 'offline' && retry === 0) {
    return { options: [], error: 'Recent drafts are temporarily unavailable.' };
  }
  if (term === 'outage' || term === 'offline') {
    return { options: titles.filter((option) => option.value === 'incident') };
  }
  return {
    options: titles.filter((option) =>
      term === defaultTitle
        ? option.value === 'release'
        : option.label.toLowerCase().includes(term),
    ),
  };
}

export function RemoteTitle({ ctx }: PreviewProps): ReactElement {
  const editor = useRef<HTMLInputElement>(null);
  const revision = useRef(0);
  const pendingResets = useRef(new Set<Event>());
  const [query, setQuery] = useState({ text: defaultTitle, revision: 0 });
  const [saved, setSaved] = useState<string>();
  const publicationStatus = useCallback((forRevision: number) => {
    if (forRevision !== revision.current) {
      return 'superseded';
    }
    return pendingResets.current.size === 0 ? 'current' : 'waiting';
  }, []);
  const results = useDemoPickerLookup({
    query: query.text,
    revision: query.revision,
    publicationStatus,
    lookup: recentDrafts,
  });

  function edit(text: string) {
    setQuery({ text, revision: ++revision.current });
    setSaved(undefined);
  }

  return (
    <div className="picker-stage">
      <form
        {...ctx.form}
        style={{ inlineSize: 'min(100%, 20rem)' }}
        onSubmit={(event) => {
          event.preventDefault();
          const title = new FormData(event.currentTarget).get('title');
          setSaved(typeof title === 'string' ? title : undefined);
        }}
        onReset={(event) => {
          if (ctx.story?.controls.cancelReset === true) {
            event.preventDefault();
          }
          const reset = event.nativeEvent;
          const owner = event.currentTarget;
          const node = editor.current;
          if (!reset.isTrusted || reset.defaultPrevented || node?.form !== owner) {
            return;
          }
          const beforeReset = revision.current;
          pendingResets.current.add(reset);
          // Observe the native value after all listeners have had a chance to cancel.
          setTimeout(() => {
            pendingResets.current.delete(reset);
            if (
              !reset.defaultPrevented &&
              editor.current === node &&
              node.form === owner &&
              revision.current === beforeReset
            ) {
              edit(node.value);
            }
          }, 0);
        }}
      >
        <Stack gap={12}>
          <FormField label="Remote document title">
            <Autocomplete
              {...ctx.subject}
              {...results}
              ref={editor}
              name="title"
              defaultValue={defaultTitle}
              onValueChange={edit}
              filter={false}
              browsable
            />
          </FormField>
          <Flex gap={8} wrap="wrap">
            <Button type="submit">Save title</Button>
            <Button type="reset" variant="secondary" tone="neutral">
              Reset title
            </Button>
          </Flex>
          {saved !== undefined && <output>{saved}</output>}
        </Stack>
      </form>
    </div>
  );
}
