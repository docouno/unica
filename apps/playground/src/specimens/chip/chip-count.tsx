import { Button, Chip, ChipGroup, Stack, Text } from '@docouno/unica';
import { useState } from 'react';
import type { FormEvent } from 'react';
import type { PreviewProps } from '../../workbench/types.js';

export function ChipCounts({ ctx }: PreviewProps) {
  const larger = ctx.story?.controls.larger !== false;
  const [submitted, setSubmitted] = useState('');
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
  const options = entries.map(({ value, text, count, ...rest }) => ({
    ...rest,
    value,
    label: text,
    count,
  }));

  return (
    <form onSubmit={submit} onReset={() => setSubmitted('')}>
      <Stack gap={12} style={{ maxInlineSize: 300, marginInline: 'auto' }}>
        <div>
          <Chip name="favorites" value="yes" defaultChecked size="s" count={0}>
            Favorites
          </Chip>
        </div>
        <ChipGroup label="Format" name="format" size="s" defaultValue="notes" items={options} />
        <ChipGroup
          label="Topics"
          name="topic"
          size="s"
          multiple
          defaultValue={['notes']}
          items={options}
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
