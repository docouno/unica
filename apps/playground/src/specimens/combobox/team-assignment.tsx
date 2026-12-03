import { useState } from 'react';
import { Button, Combobox, Flex, FormField, Stack, Text } from '@docouno/unica';
import '@docouno/unica/styles.css';
import { teams } from './team-options.js';
import { longTeam, regionalTeams } from './regional-teams.js';

const catalog = [
  ...teams.map((section) =>
    section.label === 'Operations'
      ? { ...section, options: [...section.options, longTeam] }
      : section,
  ),
  regionalTeams,
];

export function TeamAssignment({ fieldProps = {}, formProps = {}, surface = 'overlay' } = {}) {
  const [invalid, setInvalid] = useState(false);
  const [saved, setSaved] = useState('');

  function clearFeedback() {
    setInvalid(false);
    setSaved('');
  }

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
      onInvalid={() => {
        setInvalid(true);
        setSaved('');
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const id = new FormData(event.currentTarget).get('team');
        const selected = catalog
          .flatMap((section) => section.options)
          .find((team) => team.value === id);
        setInvalid(false);
        setSaved(selected?.label ?? '');
      }}
      onReset={(event) => {
        const reset = event.nativeEvent;
        if (reset.isTrusted) {
          setTimeout(() => {
            if (!reset.defaultPrevented) {
              clearFeedback();
            }
          }, 0);
        }
      }}
    >
      <Stack gap={8}>
        <FormField
          label="Escalation team"
          required
          status={invalid ? 'danger' : 'neutral'}
          description="This team receives incident notifications."
          message={invalid ? 'Choose a team from the list before saving.' : undefined}
        >
          <Flex gap={12} align="start" wrap="wrap">
            <Combobox
              {...fieldProps}
              name="team"
              iconLeft={null}
              options={catalog}
              defaultValue="data"
              style={{ flex: '1 1 10rem', minInlineSize: 0 }}
              onValueChange={clearFeedback}
              onInputValueChange={clearFeedback}
            />
            <Button type="submit" aria-label="Save assignment">
              Save
            </Button>
          </Flex>
        </FormField>
        {saved && (
          <Text as="p" size="caption-l" color="secondary" role="status">
            <bdi>Assigned to {saved}.</bdi>
          </Text>
        )}
      </Stack>
    </form>
  );
}
