import {
  Alert,
  AlertDescription,
  AuthCardShell,
  Button,
  FormField,
  Input,
  Link,
} from '@docouno/unica';

export default function AccessPage() {
  return (
    <AuthCardShell
      title="Sign in"
      description="Use your work email to access the workspace."
      footer={<Link href="#help">Request access</Link>}
    >
      <form style={{ display: 'grid', gap: 16 }}>
        <Alert status="danger">
          <AlertDescription>
            This workspace requires an email address registered with your team. Check the email in
            your invitation, then try again. Contact a workspace administrator if the problem
            persists.
          </AlertDescription>
        </Alert>
        <FormField label="Work email">
          <Input name="email" type="email" width="full" />
        </FormField>
        <FormField label="Password">
          <Input name="password" type="password" width="full" />
        </FormField>
        <Button type="submit">Continue</Button>
      </form>
    </AuthCardShell>
  );
}
