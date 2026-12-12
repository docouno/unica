# PageHeader

Use `PageHeader` at the start of page content. Keep workspace navigation and dock controls in [AppShellHeader](app-shell.md#build-a-workspace).

```tsx
import { Badge, Button, PageHeader } from '@docouno/unica';
import '@docouno/unica/styles.css';

export function LibraryHeader() {
  return (
    <PageHeader
      eyebrow="Workspace"
      title="Project library"
      status={<Badge status="success">Synced</Badge>}
      description="Browse shared documents and drafts."
      meta={
        <>
          <span>18 documents</span>
          <span>4 contributors</span>
        </>
      }
      actions={
        <Button asChild>
          <a href="/documents/new">New document</a>
        </Button>
      }
    />
  );
}
```

## Props and reading order

`PageHeaderProps` accepts native `header` attributes and uses named slots for all content. Place the page body after the header, with spacing set by their parent.

| Prop | Type | Behavior |
| --- | --- | --- |
| `eyebrow` | `ReactNode` | Optional context above the title. |
| `mark` | `ReactNode` | Optional decoration beside the title. Its wrapper is inert and hidden from assistive technology. |
| `title` | `ReactNode`, required | Visible heading content. Long titles wrap in full. |
| `level` | `HeadingTag` | Defaults to `h1`. Choose `h1` through `h6` for the document outline. [Title](title.md) keeps the `heading-l` size at every level. |
| `status` | `ReactNode` | Optional content beside the heading, read separately from its accessible name. |
| `description` | `ReactNode` | Optional supporting text below the title. |
| `meta` | `ReactNode` | Optional facts that wrap with a 16px column gap. |
| `actions` | `ReactNode` | Optional links and buttons in source order. |
| `ref` | `Ref<HTMLElement>` | The entire `header`. |

The text column has a preferred width of 22rem. If that column, a 24px gap and the actions cannot fit together, the actions move to the next row with a 12px gap. They stay at the inline end in both writing directions and wrap with 8px between controls. Omitted slots leave no gaps.

The header adds no tab stop. Links and buttons retain their keyboard behavior, focus indicators and native form associations. Use `type="submit"` and the form's ID in `form` for a save button outside its form.
