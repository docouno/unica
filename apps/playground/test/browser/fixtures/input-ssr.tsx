import { Input } from '@docouno/unica';
import { useEffect, useRef, useState } from 'react';

export default function ServerInputs() {
  const form = useRef<HTMLFormElement>(null);
  const [events, setEvents] = useState(0);
  const [owned, setOwned] = useState('  user@site.test, \tnext@site.test  ');
  useEffect(() => {
    form.current?.setAttribute('data-input-hydrated', '');
  }, []);
  return (
    <form ref={form} data-testid="ssr-form">
      <label htmlFor="ssr-local">Server default</label>
      <Input
        id="ssr-local"
        name="local"
        width="auto"
        defaultValue={'ini\ntial'}
        clearable
        onChange={() => setEvents(events + 1)}
      />
      <label htmlFor="ssr-owner">Server owner</label>
      <Input
        id="ssr-owner"
        name="owner"
        type="email"
        multiple
        width="auto"
        value={owned}
        clearable
        onChange={(event) => {
          setOwned(event.currentTarget.value);
          setEvents(events + 1);
        }}
      />
      <Input
        aria-label="Server password"
        type="password"
        width="auto"
        defaultValue={'A💡e\u0301\n👨‍👩‍👧‍👦🇬🇧👍🏽語'}
      />
      <button type="reset">Reset SSR input</button>
      <output data-testid="ssr-events">{events}</output>
    </form>
  );
}
