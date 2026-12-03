import { useState } from 'react';
import { Autocomplete, Button, Flex, FormField, Stack, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';
import { titles } from './document-titles.js';

export function FreeTitle({ fieldProps = {}, formProps = {}, surface = 'overlay' } = {}) {
  const [saved, setSaved] = useState('');
  return (
    <form
      {...formProps}
      data-surface={surface}
      className={surface === 'overlay' ? 'unica-overlay-surface' : undefined}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        inlineSize: 'min(100%, 32rem)',
        padding: surface === 'overlay' ? 'var(--surface-s-padding)' : undefined,
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const title = new FormData(event.currentTarget).get('title');
        setSaved(typeof title === 'string' ? title : '');
      }}
    >
      <Stack gap={8}>
        <FormField
          label="Document title"
          required
          description="Choose a recent title or write your own."
        >
          <Flex gap={12} align="start" wrap="wrap">
            <Autocomplete
              {...fieldProps}
              name="title"
              options={titles}
              placeholder="Enter a title"
              browsable
              style={{ flex: '1 1 10rem', minInlineSize: 0 }}
              onValueChange={() => setSaved('')}
            />
            <Button type="submit">Save title</Button>
          </Flex>
        </FormField>
        {saved && (
          <Text size="caption-l" color="secondary" role="status">
            <bdi dir="ltr">
              Saved “<bdi>{saved}</bdi>”
            </bdi>
          </Text>
        )}
      </Stack>
    </form>
  );
}
