import '@fontsource-variable/inter';
import { Input } from '@docouno/unica';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useState } from 'react';

export default function AutoInputFixture() {
  const [password, setPassword] = useState('');
  return (
    <>
      <form data-testid="auto-form">
        <Input
          id="auto-width"
          aria-label="Auto width"
          width="auto"
          defaultValue="abc"
          placeholder="Search project documents"
          iconLeft={EnvelopeSimpleIcon}
          prefix="@"
          clearable
        />
      </form>
      <Input
        aria-label="Auto password"
        type="password"
        width="auto"
        value={password}
        onChange={(event) => setPassword(event.currentTarget.value)}
      />
      <button type="button" onClick={() => setPassword('')}>
        Clear password value
      </button>
    </>
  );
}
