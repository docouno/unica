import { defineComponent } from '../../workbench/types.js';
import type { ComponentValues, PropSchema } from '../../workbench/types.js';
import { accessHeading, credentialError } from './access.js';
import { AccessPreview } from './auth-card-shell.examples.js';

const props = {
  title: {
    kind: 'string',
    group: 'Heading',
    publicType: 'ReactNode',
    default: '',
    description: 'Required page heading. Leave blank to use the title for the selected example.',
  },
  description: {
    kind: 'slot',
    group: 'Heading',
    default: 'instructions',
    choices: [{ value: 'none' }, { value: 'instructions', label: 'Instructions' }],
    description: 'Supporting text below the title.',
  },
  brand: {
    kind: 'slot',
    group: 'Heading',
    default: 'books',
    choices: [{ value: 'none' }, { value: 'books', label: 'Books icon' }],
    description: 'Brand artwork above the title.',
  },
  children: {
    kind: 'slot',
    group: 'Content',
    default: 'ready',
    choices: [
      { value: 'ready', label: 'Credentials form' },
      { value: 'error', label: 'Form with error' },
      { value: 'message', label: 'Message' },
    ],
    description: 'The application supplies the form, feedback or message.',
  },
  footer: {
    kind: 'slot',
    group: 'Content',
    default: 'link',
    choices: [{ value: 'none' }, { value: 'link', label: 'Request access' }],
    description: 'Optional footer after the content.',
  },
} as const satisfies PropSchema;

function accessCode({
  children = 'ready',
  title,
  description,
  brand = 'books',
  footer = 'link',
}: Partial<ComponentValues<typeof props>>) {
  const message = children === 'message';
  const heading = accessHeading(message, title, description !== 'none');
  const content = message
    ? '<Text size="body-s" color="secondary">The link expires in 15 minutes. Keep this page open while you check your inbox.</Text>'
    : `<form style={{ display: 'grid', gap: 16 }} onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}>
        ${
          children === 'error'
            ? `{!submitted && <Alert status="danger">
                <AlertTitle>We couldn’t verify your credentials</AlertTitle>
                <AlertDescription>${credentialError}</AlertDescription>
              </Alert>}`
            : ''
        }
        <FormField label="Work email" controlId={id + '-email'} required>
          <Input id={id + '-email'} name="email" type="email" autoComplete="email" width="full" required />
        </FormField>
        <FormField label="Password" controlId={id + '-password'} required>
          <Input id={id + '-password'} name="password" type="password" autoComplete="current-password" width="full" required />
        </FormField>
        <Button type="submit" width="full">Continue</Button>
        {submitted && <Text role="status" size="body-s">Sign-in details are ready for verification.</Text>}
      </form>`;
  const page = `<main>
    <AuthCardShell title={${JSON.stringify(heading.title)}}
      ${heading.description ? `description={${JSON.stringify(heading.description)}}` : ''}
      ${brand === 'books' ? 'brand={<Icon icon={BooksIcon} size="l" usage="slot" />}' : ''}
      ${footer === 'link' ? 'footer={<Link href="?item=07-invite-access-modal">Request workspace access</Link>}' : ''}>
      ${content}
    </AuthCardShell>
  </main>`;
  return `${message ? '' : "import { useId, useState } from 'react';"}
import { Alert, AlertDescription, AlertTitle, AuthCardShell, Button, FormField, Icon, Input, Link, Text } from '@docouno/unica';
${brand === 'books' ? "import { BooksIcon } from '@phosphor-icons/react/ssr';" : ''}

export function AccessPage() {
  ${message ? '' : 'const id = useId(); const [submitted, setSubmitted] = useState(false);'}
  return (${page});
}`;
}

export default defineComponent({
  id: 'auth-card-shell',
  title: 'AuthCardShell',
  category: 'Layout',
  status: 'UI',
  summary: 'A centered standalone card for an access form or status.',
  props,
  render: ({ ctx, values }) => (
    <AccessPreview
      key={values.children}
      ctx={ctx}
      state={values.children}
      title={values.title}
      description={values.description === 'instructions'}
      brand={values.brand === 'books'}
      footer={values.footer === 'link'}
    />
  ),
  code: accessCode,
  states: [
    { id: 'content', title: 'Body content and optional brand', rows: 'children', cols: 'brand' },
  ],
  cases: [
    {
      id: 'short-window',
      title: 'A long error in a short standalone viewport',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Start at the heading. Tab through the form to the footer link, then Shift+Tab back. The page scrolls as the focused control changes.',
      render: ({ ctx }) => <AccessPreview ctx={ctx} state="error" short />,
    },
  ],
  compositions: [
    {
      id: 'access-form',
      title: 'Credentials form and an access link',
      mode: 'live',
      caption: 'The application example handles submission. No credentials leave the preview.',
      render: ({ ctx }) => <AccessPreview ctx={ctx} />,
      code: accessCode({}),
    },
    {
      id: 'message',
      title: 'Access link sent',
      mode: 'pinned',
      render: ({ ctx }) => <AccessPreview ctx={ctx} state="message" brand={false} />,
      code: accessCode({ children: 'message', brand: 'none' }),
    },
  ],
});
