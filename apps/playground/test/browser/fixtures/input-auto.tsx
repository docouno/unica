import '@fontsource-variable/inter';
import { Input } from '@docouno/unica';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useState } from 'react';

export default function AutoInputFixture() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(true);
  const [multiple, setMultiple] = useState(false);
  const [owner, setOwner] = useState('   ');
  return (
    <>
      <textarea
        aria-label="Owner text"
        value={owner}
        onChange={(event) => setOwner(event.currentTarget.value)}
      />
      <button type="button" onClick={() => setEmail(!email)}>
        Switch email and text
      </button>
      <button type="button" onClick={() => setMultiple(!multiple)}>
        Toggle multiple
      </button>
      <div>
        <Input
          id="sized-owner"
          aria-label="Fitted owner"
          width="auto"
          type={email ? 'email' : 'text'}
          multiple={multiple}
          placeholder="Work email address for this workspace"
          value={owner}
          clearable
        />
      </div>
      <Input
        id="local-email"
        aria-label="Local email"
        width="auto"
        type="email"
        placeholder="Work email address for this workspace"
      />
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
        placeholder="Account password"
        type={showPassword ? 'text' : 'password'}
        width="auto"
        value={password}
        onChange={(event) => setPassword(event.currentTarget.value)}
      />
      <button type="button" onClick={() => setShowPassword(!showPassword)}>
        Toggle password visibility
      </button>
      <button type="button" onClick={() => setPassword('')}>
        Clear password value
      </button>
    </>
  );
}
