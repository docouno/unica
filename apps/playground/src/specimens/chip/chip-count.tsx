import { Button, Chip, ChipGroup, Stack, Text } from '@docouno/unica';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import '../../prototypes/chip/chip-count.css';
import type { PreviewProps } from '../../workbench/types.js';

function CountLabel({
  label,
  count,
  countId,
}: {
  label: string;
  count?: string | number | undefined;
  countId: string;
}) {
  return (
    <span className="chip-count-preview">
      <span className="chip-count-preview-label">{label}</span>
      {count !== undefined && (
        <span className="chip-count-preview-number" id={countId} aria-hidden="true">
          {count}
        </span>
      )}
    </span>
  );
}

export function ChipCounts({ ctx }: PreviewProps) {
  const id = useId();
  const larger = ctx.story?.controls.larger !== false;
  const [submitted, setSubmitted] = useState('');
  const form = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    // Bridge the current ChipGroup option API for this study using the native controls.
    // The shipped count API can attach each description while rendering the option.
    for (const field of form.current?.querySelectorAll(
      'input[name="format"], input[name="topic"]',
    ) ?? []) {
      if (!(field instanceof HTMLInputElement) || field.value === 'uncategorized') {
        continue;
      }
      field.setAttribute('aria-describedby', `${id}-${field.name}-${field.value}`);
    }
  }, [id]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const entries = Array.from(new FormData(event.currentTarget).entries());
    setSubmitted(
      entries
        .map(([name, value]) => `${name} = ${typeof value === 'string' ? value : value.name}`)
        .join(' · ') || 'No selections',
    );
  }

  const entries = [
    { value: 'notes', text: 'Notes', count: larger ? 10 : 9 },
    {
      value: 'references',
      text: 'Cross-disciplinary reference material',
      count: larger ? '1,000' : 999,
    },
    { value: 'archive', text: 'Archive', count: 0, disabled: true },
    { value: 'uncategorized', text: 'Uncategorized', count: undefined },
  ] as const;
  const options = (name: string) =>
    entries.map(({ value, text, count, ...rest }) => ({
      ...rest,
      value,
      textValue: text,
      label: <CountLabel label={text} count={count} countId={`${id}-${name}-${value}`} />,
    }));

  return (
    <form ref={form} onSubmit={submit} onReset={() => setSubmitted('')}>
      <Stack gap={12} style={{ maxInlineSize: 300, marginInline: 'auto' }}>
        <div>
          <Chip
            name="favorites"
            value="yes"
            defaultChecked
            size="s"
            textValue="Favorites"
            aria-describedby={`${id}-favorites`}
          >
            <CountLabel label="Favorites" count={0} countId={`${id}-favorites`} />
          </Chip>
        </div>
        <ChipGroup
          label="Format"
          name="format"
          size="s"
          defaultValue="notes"
          items={options('format')}
        />
        <ChipGroup
          label="Topics"
          name="topic"
          size="s"
          multiple
          defaultValue={['notes']}
          items={options('topic')}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button type="submit" size="s" tone="neutral">
            Submit filters
          </Button>
          <Button type="reset" size="s" variant="ghost" tone="neutral">
            Reset filters
          </Button>
        </div>
        {submitted && (
          <Text as="p" role="status" size="body-xs">
            {submitted}
          </Text>
        )}
      </Stack>
    </form>
  );
}
