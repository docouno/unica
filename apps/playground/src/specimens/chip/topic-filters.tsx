import { useId, useState } from 'react';
import { Button, Chip, Flex, Input, Stack, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';

const topics = ['Drawing', 'Painting', 'Photography'];
const techniques = ['Ink', 'Charcoal', 'Pencil'];

export function TopicFilters({ chipProps = {} } = {}) {
  const panel = useId();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(['Painting']);

  const match = query.trim().toLowerCase();
  const visible = query.trim()
    ? [...topics, ...techniques].filter((name) => name.toLowerCase().includes(match))
    : topics;

  function choice(name = '') {
    return (
      <Chip
        key={name}
        {...(name === 'Drawing' ? chipProps : {})}
        size="s"
        checked={selected.includes(name)}
        onCheckedChange={(checked) =>
          setSelected(checked ? [...selected, name] : selected.filter((item) => item !== name))
        }
        disclosure={
          name === 'Drawing' && !query.trim()
            ? {
                label: 'Drawing techniques',
                expanded,
                controls: panel,
                onExpandedChange: setExpanded,
              }
            : undefined
        }
      >
        {name}
      </Chip>
    );
  }

  return (
    <Stack gap={4} style={{ inlineSize: 'min(100%, 20rem)' }}>
      <Flex gap={8} wrap="wrap" align="center" justify="space-between">
        <Text size="body-s" weight="semibold">
          Topics ({selected.length})
        </Text>
        <Button
          size="s"
          variant="secondary"
          tone="neutral"
          disabled={!selected.length && !query}
          onClick={() => {
            setSelected([]);
            setQuery('');
          }}
        >
          Reset all
        </Button>
      </Flex>
      <Input
        size="s"
        aria-label="Find a topic"
        placeholder="Find a topic"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-4) var(--space-8)',
          marginBlockStart: 'var(--space-2)',
        }}
      >
        {visible.length ? visible.map(choice) : <Text size="body-s">No matching topics</Text>}
      </div>
      <div id={panel} hidden={!expanded || Boolean(query.trim())}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-4) var(--space-8)',
            paddingInlineStart: 'var(--space-12)',
            borderInlineStart: '1px solid var(--border-subtle)',
          }}
        >
          {!query.trim() && techniques.map(choice)}
        </div>
      </div>
    </Stack>
  );
}
