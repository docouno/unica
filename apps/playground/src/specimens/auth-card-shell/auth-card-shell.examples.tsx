import {
  Alert,
  AlertDescription,
  AlertTitle,
  AuthCardShell,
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
import type { PreviewContext } from '../../workbench/types.js';
import { accessHeading, credentialError } from './access.js';
import './auth-card-shell.examples.css';

export function AccessPreview({
  ctx,
  state = 'ready',
  title,
  description,
  brand = true,
  footer = true,
  short = false,
}: {
  readonly ctx: PreviewContext;
  readonly title?: string;
  readonly description?: boolean;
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
          {...accessHeading(state === 'message', title, description)}
          brand={brand && <Icon icon={BooksIcon} size="l" usage="slot" />}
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
              className="auth-preview-form"
              onSubmit={(event) => {
                event.preventDefault();
                setSubmitted(true);
              }}
            >
              {state === 'error' && !submitted && (
                <Alert status="danger">
                  <AlertTitle>We couldn’t verify your credentials</AlertTitle>
                  <AlertDescription>{credentialError}</AlertDescription>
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
