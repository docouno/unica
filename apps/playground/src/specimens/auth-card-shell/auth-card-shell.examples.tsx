import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  FormField,
  Icon,
  Input,
  Link,
  Text,
} from '@docouno/unica';
import { BooksIcon } from '@phosphor-icons/react/ssr';
import { useId, useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { AuthCardShell } from '../../prototypes/auth-card-shell/auth-card-shell.proto.js';
import type { PreviewContext } from '../../workbench/types.js';
import './auth-card-shell.examples.css';

export function AccessPreview({
  ctx,
  state = 'ready',
  brand = true,
  footer = true,
  short = false,
}: {
  readonly ctx: PreviewContext;
  readonly state?: 'ready' | 'error' | 'message';
  readonly brand?: boolean;
  readonly footer?: boolean;
  readonly short?: boolean;
}) {
  const id = useId();
  const [submitted, setSubmitted] = useState(false);
  return (
    <OverlayExampleFrame
      ctx={ctx}
      height={short ? 480 : 570}
      title="Standalone access preview"
      className={short ? 'auth-preview-frame auth-preview-frame-short' : 'auth-preview-frame'}
      linksToParent
    >
      <main className="auth-preview-standalone">
        <AuthCardShell
          {...ctx.subject}
          title={state === 'message' ? 'Check your email' : 'Sign in to the workspace'}
          brand={brand && <Icon icon={BooksIcon} size="l" usage="slot" />}
          description={
            state === 'message'
              ? 'We sent an access link to your work email.'
              : 'Use your work email to continue to the knowledge base.'
          }
          footer={
            footer && <Link href="?item=07-invite-access-modal">Request workspace access</Link>
          }
        >
          {state === 'message' ? (
            <Text size="body-s" color="secondary">
              The link expires in 15 minutes. Keep this page open while you check your inbox.
            </Text>
          ) : (
            <form
              {...ctx.form}
              className="auth-preview-form"
              onSubmit={(event) => {
                event.preventDefault();
                setSubmitted(true);
              }}
            >
              {state === 'error' && !submitted && (
                <Alert status="danger">
                  <AlertTitle>We couldn’t verify your credentials</AlertTitle>
                  <AlertDescription>
                    Your organization changed its access policy. Check that you are using the email
                    registered with your team, then try again. Contact a workspace administrator if
                    you still cannot sign in.
                  </AlertDescription>
                </Alert>
              )}
              <FormField label="Work email" controlId={id + '-email'} required>
                <Input
                  id={id + '-email'}
                  type="email"
                  name="email"
                  autoComplete="email"
                  width="full"
                  required
                />
              </FormField>
              <FormField label="Password" controlId={id + '-password'} required>
                <Input
                  id={id + '-password'}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  width="full"
                  required
                />
              </FormField>
              <Button type="submit" width="full">
                Continue
              </Button>
              <Text role="status" size="body-s" className="auth-preview-receipt">
                {submitted ? 'Sign-in details are ready for verification.' : null}
              </Text>
            </form>
          )}
        </AuthCardShell>
      </main>
    </OverlayExampleFrame>
  );
}
