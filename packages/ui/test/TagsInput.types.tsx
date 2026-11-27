import { createRef } from 'react';
import { TagsInput } from '../src/index.js';
import type { TagsInputProps } from '../src/index.js';
import type { TagsInputProps as ServerTagsInputProps } from '../src/server.js';

const ref = createRef<HTMLTextAreaElement>();
const copy: NonNullable<TagsInputProps['messages']> = {
  removeLabel: (value) => `Delete ${value}`,
  invalidLine: (line, reason) => `${line} · ${reason}`,
};
const fromServer: ServerTagsInputProps = { value: [], defaultInputValue: 'Draft' };

<TagsInput {...fromServer} ref={ref} name="topics" form="form-id" messages={copy} />;
<TagsInput defaultValue={[]} inputValue="" />;
<TagsInput value={[]} inputValue="" />;
<TagsInput defaultValue={[]} defaultInputValue="" />;

// @ts-expect-error The list has one authority.
<TagsInput value={[]} defaultValue={[]} />;
// @ts-expect-error The draft has one authority.
<TagsInput inputValue="" defaultInputValue="" />;
// @ts-expect-error The public ref points to the persistent textarea.
<TagsInput ref={createRef<HTMLDivElement>()} />;
// @ts-expect-error Owned validation state comes from the component.
<TagsInput aria-invalid />;
// @ts-expect-error Native maxLength would truncate the source batch.
<TagsInput maxLength={10} />;
// @ts-expect-error Draft changes use onInputValueChange.
<TagsInput onChange={() => {}} />;
