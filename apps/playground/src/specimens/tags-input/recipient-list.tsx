import { useState } from 'react';
import { Button, Flex, FormField, Stack, TagsInput, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function RecipientList({ fieldProps = {} } = {}) {
  const [recipients, setRecipients] = useState(['editor@example.org']);
  const [preview, setPreview] = useState('');
  return (
    <form
      style={{ inlineSize: 'min(100%, 30rem)' }}
      onReset={() => setPreview('')}
      onSubmit={(event) => {
        event.preventDefault();
        const addresses = new FormData(event.currentTarget)
          .getAll('recipient')
          .filter((value) => typeof value === 'string');
        setPreview(addresses.length ? addresses.join(', ') : 'No recipients selected.');
      }}
    >
      <Stack gap={16}>
        <FormField
          label="Recipients"
          required
          description={
            <bdi>
              Enter one address per line. Add or clear the draft before previewing the list.
            </bdi>
          }
        >
          <TagsInput
            {...fieldProps}
            name="recipient"
            value={recipients}
            onValueChange={(next) => {
              setRecipients([...next]);
              setPreview('');
            }}
            onInputValueChange={() => setPreview('')}
            validate={(value) =>
              /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(value)
                ? undefined
                : 'Enter one complete address.'
            }
          />
        </FormField>
        <Flex gap={8} wrap="wrap">
          <Button type="submit" variant="secondary" tone="neutral">
            Preview recipient list
          </Button>
          <Button type="reset" variant="ghost" tone="neutral">
            Reset draft
          </Button>
        </Flex>
        <Text role="status" size="body-s" style={{ overflowWrap: 'anywhere' }}>
          <bdi>{preview}</bdi>
        </Text>
      </Stack>
    </form>
  );
}
