import { useState } from 'react';
import { Card, FormField, Stack, TagsInput, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';

const notes = [
  { title: 'Interview guide', topics: ['Research', 'Interviews'] },
  { title: 'Type specimens', topics: ['Design'] },
  { title: 'Usability findings', topics: ['Research', 'Design'] },
];

export function TopicFilter({ fieldProps = {} } = {}) {
  const [topics, setTopics] = useState(['Research']);
  const matches = notes.filter(
    (note) =>
      topics.length === 0 ||
      topics.some((topic) =>
        note.topics.some((label) => label.toLowerCase() === topic.toLowerCase()),
      ),
  );
  return (
    <Stack gap={16} style={{ inlineSize: 'min(100%, 30rem)' }}>
      <FormField
        label="Filter notes by topic"
        description={
          <bdi>
            Add any matching topic to include its notes. Remove all topics to see every note.
          </bdi>
        }
      >
        <TagsInput {...fieldProps} value={topics} onValueChange={(next) => setTopics([...next])} />
      </FormField>
      <Card variant="subtle" size="s">
        <Stack gap={12}>
          <Text size="body-s" weight="semibold" role="status">
            <bdi>
              {matches.length} {matches.length === 1 ? 'matching note' : 'matching notes'}
            </bdi>
          </Text>
          {matches.length > 0 && (
            <Stack role="list" aria-label="Matching notes" gap={12}>
              {matches.map((note) => (
                <Stack role="listitem" gap={4} key={note.title}>
                  <Text size="body-s">{note.title}</Text>
                  <Text size="caption-l" color="secondary">
                    <bdi>{note.topics.join(' · ')}</bdi>
                  </Text>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
