# AuthCardShell

Use `AuthCardShell` for a standalone access form or a message with a next step. The page supplies the `main` landmark. The shell centers a [Card](card.md) and renders the page heading.

```tsx
import { AuthCardShell, Button, FormField, Input, Link, Stack } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function RequestAccessPage() {
  return (
    <main>
      <AuthCardShell
        title="Request access"
        description="Use your work email to request an invitation."
        footer={<Link href="/sign-in">Back to sign in</Link>}
      >
        <form method="post" action="/access">
          <Stack gap={16}>
            <FormField label="Work email" required>
              <Input type="email" name="email" autoComplete="email" />
            </FormField>
            <Button type="submit">Request invitation</Button>
          </Stack>
        </form>
      </AuthCardShell>
    </main>
  );
}

export function RequestSentPage() {
  return (
    <main>
      <AuthCardShell
        title="Request sent"
        description="Check your inbox for an invitation."
        footer={<Link href="/">Return home</Link>}
      />
    </main>
  );
}
```

## Props and layout

`AuthCardShellProps` accepts native `div` attributes on the outer container.

| Prop | Type | Behavior |
| --- | --- | --- |
| `brand` | `ReactNode` | Optional mark above the heading. Supply an accessible name for meaningful artwork and hide decorative artwork from assistive technology. |
| `title` | `ReactNode`, required | The page's `h1`, set in `heading-m`. |
| `description` | `ReactNode` | Optional supporting text below the heading. |
| `children` | `ReactNode` | Optional body, including any form and feedback. |
| `footer` | `ReactNode` | Optional links or status. Items wrap in source order. |
| `ref` | `Ref<HTMLDivElement>` | The outer container. |

The shell reserves at least `100dvh`. The card grows to 27rem wide with 16px side gutters and 24px above and below. If a form or error message makes the card taller than the available space, the card starts at the top gutter and the document scrolls to the last action. If the page provides its own header and footer, set `min-block-size: 0` on the shell and size the surrounding area in the page layout.

The shell leaves initial focus to the page. Tab visits the controls and footer links in order. The application supplies the form, validation, feedback and navigation. Native submit and reset behavior comes from the form and its controls.
