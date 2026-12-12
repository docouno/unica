export const credentialError =
  'Your organization changed its access policy. Check that you are using the email registered with your team, then try again. Contact a workspace administrator if you still cannot sign in.';

export function accessHeading(message: boolean, title = '', description = true) {
  return {
    title: title.trim() || (message ? 'Check your email' : 'Sign in to the workspace'),
    description: description
      ? message
        ? 'We sent an access link to your work email.'
        : 'Use your work email to continue to the knowledge base.'
      : undefined,
  };
}
