import { choice } from '../control-props.js';
import { defineComponent } from '../../workbench/types.js';
import { AccessPreview } from './auth-card-shell.examples.js';

export default defineComponent({
  id: 'auth-card-shell',
  title: 'AuthCardShell',
  category: 'Layout',
  status: 'Proto',
  summary: 'A centered standalone card for an access form or status.',
  form: 'inline',
  props: {
    state: {
      ...choice(
        'Preview',
        'Choose the content supplied by the page.',
        ['ready', 'error', 'message'],
        'ready',
      ),
      demo: true,
    },
    brand: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Show a passive mark.',
    },
    footer: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Show the footer link.',
    },
  },
  render: ({ ctx, values }) => (
    <AccessPreview
      key={values.state}
      ctx={ctx}
      state={values.state}
      brand={values.brand}
      footer={values.footer}
    />
  ),
  code: (
    v,
  ) => `import { Alert, AlertTitle, Button, FormField, Icon, Input, Link, Text } from '@docouno/unica';
import { BooksIcon } from '@phosphor-icons/react/ssr';
import { AuthCardShell } from './auth-card-shell.proto.js';

<main>
  <AuthCardShell title="${v.state === 'message' ? 'Check your email' : 'Sign in to the workspace'}"
    ${v.brand ? 'brand={<Icon icon={BooksIcon} usage="slot" />}' : ''}
    ${v.footer ? 'footer={<Link href="?item=07-invite-access-modal">Request workspace access</Link>}' : ''}>
    ${
      v.state === 'message'
        ? '<Text>We sent an access link to your work email.</Text>'
        : `<form onSubmit={(event) => event.preventDefault()}>
      ${v.state === 'error' ? '<Alert status="danger"><AlertTitle>We couldn’t verify your credentials</AlertTitle></Alert>' : ''}
      <FormField label="Work email" controlId="email"><Input id="email" name="email" type="email" required /></FormField>
      <FormField label="Password" controlId="password"><Input id="password" name="password" type="password" required /></FormField>
      <Button type="submit">Continue</Button>
    </form>`
    }
  </AuthCardShell>
</main>`,
  states: [
    { id: 'content', title: 'Body content and optional brand', rows: 'state', cols: 'brand' },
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
      code: '<main><AuthCardShell title="Sign in to the workspace" footer={<Link href="?item=07-invite-access-modal">Request workspace access</Link>}><form onSubmit={(event) => event.preventDefault()}><FormField label="Work email" controlId="email"><Input id="email" name="email" type="email" required /></FormField><FormField label="Password" controlId="password"><Input id="password" name="password" type="password" required /></FormField><Button type="submit">Continue</Button></form></AuthCardShell></main>',
    },
    {
      id: 'message',
      title: 'Access link sent',
      mode: 'pinned',
      render: ({ ctx }) => <AccessPreview ctx={ctx} state="message" brand={false} />,
      code: '<main><AuthCardShell title="Check your email" description="We sent an access link to your work email." footer={<Link href="?item=07-invite-access-modal">Request workspace access</Link>}><Text>The link expires in 15 minutes.</Text></AuthCardShell></main>',
    },
  ],
});
