import { useState } from 'react';
import { Autocomplete, Button, FormField, Stack, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';
import { blocks } from './block-commands.js';

export function InsertBlock({ fieldProps = {}, formProps = {}, surface = 'overlay' } = {}) {
  const [result, setResult] = useState('');
  return (
    <form
      {...formProps}
      data-surface={surface}
      className={surface === 'overlay' ? 'unica-overlay-surface' : undefined}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        inlineSize: 'min(100%, 34rem)',
        padding: surface === 'overlay' ? 'var(--surface-s-padding)' : undefined,
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const command = new FormData(event.currentTarget).get('command');
        const block = blocks
          .flatMap((section) => section.options)
          .find((option) => option.insertText === command && !option.disabled);
        setResult(
          block ? `${block.label} inserted.` : 'Choose an available block or enter its command.',
        );
      }}
    >
      <Stack gap={12}>
        <FormField label="Insert a block" size="s" required>
          <Autocomplete
            {...fieldProps}
            name="command"
            variant="ghost"
            placeholder="Type / to browse"
            options={blocks}
            onValueChange={() => setResult('')}
            onSelect={(option) => setResult(`${option.label} inserted.`)}
          />
        </FormField>
        <div>
          <Button type="submit" size="s">
            Insert block
          </Button>
        </div>
        {result && (
          <Text as="p" size="body-s" color="secondary" role="status">
            <bdi>{result}</bdi>
          </Text>
        )}
      </Stack>
    </form>
  );
}
