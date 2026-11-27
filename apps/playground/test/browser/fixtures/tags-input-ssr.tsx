import { TagsInput } from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';

export default function TagsInputSsr(): ReactElement {
  const [connected, setConnected] = useState('');
  return (
    <form aria-label="Hydration form" id="hydration-form">
      <label>
        SSR subject <input name="subject" defaultValue="subject" />
      </label>
      <TagsInput
        aria-label="SSR empty draft"
        name="empty"
        defaultValue={['A']}
        ref={(editor) => {
          if (editor) {
            setConnected(
              JSON.stringify({
                valid: editor.form?.checkValidity(),
                empty: editor.value,
                values: editor.form && new FormData(editor.form).getAll('controlled'),
              }),
            );
          }
        }}
      />
      <TagsInput
        aria-label="SSR preset draft"
        name="preset"
        defaultValue={['B']}
        defaultInputValue="Draft"
      />
      <TagsInput aria-label="SSR controlled draft" name="controlled" value={['C']} inputValue="" />
      <TagsInput
        aria-label="SSR disabled draft"
        name="disabled"
        disabled
        defaultInputValue="Disabled draft"
        defaultValue={['D']}
      />
      <TagsInput
        aria-label="SSR readonly draft"
        name="readonly"
        readOnly
        defaultInputValue="Read only draft"
        defaultValue={['E']}
      />
      <button type="submit">Send server form</button>
      <output>{connected}</output>
    </form>
  );
}
