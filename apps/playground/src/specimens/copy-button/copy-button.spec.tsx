import { CopyButton } from '../../prototypes/copy-button/copy-button.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { ClipboardLifecycle, CopyFeedback } from './copy-button.examples.js';
import { ReleaseReferences, ShareLink } from './copy-compositions.js';

export default defineComponent({
  id: 'copy-button',
  title: 'CopyButton',
  category: 'Actions',
  status: 'Proto',
  form: 'inline',
  summary: 'Copy a known value with feedback next to the action.',
  props: {
    text: {
      kind: 'string',
      group: 'Content',
      default: 'build-2741',
      description: 'The exact string to write to the clipboard.',
    },
    label: {
      kind: 'string',
      group: 'Content',
      default: 'Copy',
      description:
        'The localizable action name. The full button displays this label. A blank label uses Copy.',
    },
    compact: {
      kind: 'boolean',
      group: 'Geometry',
      default: false,
      description: 'Show the copy glyph in a compact action with an accessible name.',
    },
    disabled: {
      kind: 'boolean',
      group: 'Availability',
      default: false,
      description: 'Disable the native button.',
    },
  },
  code: ({ text, label, compact, disabled }) =>
    `import { CopyButton } from '../../prototypes/copy-button/copy-button.proto.js';

<CopyButton text={${JSON.stringify(text)}}${label === 'Copy' ? '' : ` label={${JSON.stringify(label)}}`}${compact ? ' compact' : ''}${disabled ? ' disabled' : ''} />`,
  render: withOverlaySurface(({ values, ctx }) => (
    <form {...ctx.form}>
      <CopyButton {...ctx.subject} {...values} />
    </form>
  )),
  states: [
    {
      id: 'availability',
      title: 'Action and availability',
      rows: 'compact',
      cols: 'disabled',
      caption: 'Compare the labelled and compact actions when available and disabled.',
    },
  ],
  cases: [
    {
      id: 'feedback',
      title: 'Clipboard feedback',
      kind: 'behavior',
      mode: 'pinned',
      caption: 'Compare pending, copied and failed feedback beside each control.',
      render: withOverlaySurface(CopyFeedback),
    },
    {
      id: 'lifecycle',
      title: 'Delayed write and retry',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Copy the reference and resolve or reject the simulated write from the toolbar. To test a late result, start a write, switch references, copy again, reject the latest write, then resolve the oldest. The failure should remain until you retry.',
      controls: {
        source: {
          kind: 'enum',
          label: 'Build reference',
          default: 'first',
          choices: [
            { value: 'first', label: 'Build 41' },
            { value: 'second', label: 'Build 42' },
          ],
        },
      },
      actions: [
        { id: 'resolve-latest', label: 'Resolve latest' },
        { id: 'reject-latest', label: 'Reject latest' },
        { id: 'resolve-oldest', label: 'Resolve oldest' },
      ],
      reset: true,
      render: withOverlaySurface(ClipboardLifecycle, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'share-link',
      title: 'Selectable share link',
      mode: 'live',
      caption:
        'The read-only field keeps the link available for manual selection if copying fails.',
      code: `import { FormField, Input, Stack } from '@docouno/unica';
import { CopyButton } from '../../prototypes/copy-button/copy-button.proto.js';

const url = 'https://example.com/guide/installation';

<Stack gap={12} align="start">
  <FormField label="Share link">
    <Input readOnly value={url} dir="ltr" />
  </FormField>
  <CopyButton text={url} label="Copy link" />
</Stack>`,
      render: withOverlaySurface(ShareLink, 'border-box'),
    },
    {
      id: 'release-references',
      title: 'Copy from record rows',
      mode: 'live',
      caption:
        'Each row copies and confirms its own value. Inspect it on a wider column or on an overlay.',
      code: `import { Code, List, ListItem, ListItemActions, ListItemContent, ListItemDescription, ListItemTitle } from '@docouno/unica';
import { CopyButton } from '../../prototypes/copy-button/copy-button.proto.js';

const build = 'build-2741';

<List markers={false} dividers size="s" aria-label="Release references">
  <ListItem>
    <ListItemContent>
      <ListItemTitle>Build reference</ListItemTitle>
      <ListItemDescription><Code>{build}</Code></ListItemDescription>
    </ListItemContent>
    <ListItemActions>
      <CopyButton text={build} label="Copy build reference" compact />
    </ListItemActions>
  </ListItem>
</List>`,
      render: withOverlaySurface(ReleaseReferences, 'border-box'),
    },
  ],
});
