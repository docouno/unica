import { Card, NavItem, NavList, Text } from '@docouno/unica';
import { BookOpenIcon, ClockCounterClockwiseIcon, UsersThreeIcon } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { defineComponent } from '../../workbench/types.js';
import type { PreviewProps } from '../../workbench/types.js';
import { toggle } from '../control-props.js';
import '../shared/workspace-studies.css';

function NavigationList({
  ctx,
  group = false,
}: PreviewProps & { readonly group?: boolean }): ReactElement {
  return (
    <div className="workspace-study-column">
      <NavList {...ctx.subject} label="Library" defaultValue="recent">
        <NavItem value="recent" label="Recent documents" icon={ClockCounterClockwiseIcon} />
        {group ? (
          <NavItem value="collections" label="Collections" icon={BookOpenIcon} defaultOpen>
            <NavItem value="interviews" label="Interviews" count={8} />
            <NavItem value="fieldnotes" label="Published field notes" count={3} />
          </NavItem>
        ) : (
          <NavItem value="shared" label="Shared with me" icon={UsersThreeIcon} count={4} />
        )}
        <NavItem value="archived" label="Archive" disabled />
      </NavList>
    </div>
  );
}

function LibrarySections({ ctx }: PreviewProps): ReactElement {
  const [value, select] = useState('recent');
  return (
    <div className="workspace-study-column">
      <NavList {...ctx.subject} label="Library" value={value} onValueChange={select}>
        <NavItem value="recent" label="Recent documents" icon={ClockCounterClockwiseIcon} />
        <NavItem value="shared" label="Shared with me" icon={UsersThreeIcon} />
      </NavList>
      <Card size="s">
        <Text weight="semibold">
          {value === 'recent' ? 'Interview synthesis' : 'Protocol checklist'}
        </Text>
        <Text as="p" size="body-s" color="secondary">
          {value === 'recent' ? 'Edited today' : 'Shared by the research team'}
        </Text>
      </Card>
    </div>
  );
}

export default defineComponent({
  id: 'nav-list',
  title: 'NavList',
  category: 'Workspace',
  status: 'UI',
  componentName: 'NavList',
  summary: 'Destinations and collapsible groups for moving through a workspace.',
  props: {
    groups: { ...toggle('Content', 'Include a group of nested destinations.'), demo: true },
  },
  render: ({ ctx, values }) => <NavigationList ctx={ctx} group={values.groups} />,
  code: ({ groups }) => `<NavList label="Library" defaultValue="recent">
  <NavItem value="recent" label="Recent documents" />
  ${
    groups
      ? '<NavItem value="collections" label="Collections" defaultOpen>\n    <NavItem value="interviews" label="Interviews" />\n  </NavItem>'
      : '<NavItem value="shared" label="Shared with me" />'
  }
  <NavItem value="archived" label="Archive" disabled />
</NavList>`,
  cases: [
    {
      id: 'destinations',
      title: 'Current and unavailable destinations',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Choose a destination. The current row follows the selection and Archive remains unavailable.',
      render: NavigationList,
    },
    {
      id: 'groups',
      title: 'Collapsible group',
      kind: 'behavior',
      mode: 'live',
      caption: 'Collapse Collections, then expand it to reach its two destinations.',
      render: ({ ctx }) => <NavigationList ctx={ctx} group />,
    },
  ],
  compositions: [
    {
      id: 'library-sections',
      title: 'Navigation and a document preview',
      mode: 'live',
      caption: 'Change the library section to preview a document from it.',
      render: LibrarySections,
      code: `import { useState } from 'react';
import { Card, NavList, NavItem, Stack, Text } from '@docouno/unica';

export function LibrarySections() {
  const [section, setSection] = useState('recent');
  return (
    <Stack gap={12}>
      <NavList label="Library" value={section} onValueChange={setSection}>
        <NavItem value="recent" label="Recent documents" />
        <NavItem value="shared" label="Shared with me" />
      </NavList>
      <Card><Text>{section === 'recent' ? 'Interview synthesis' : 'Protocol checklist'}</Text></Card>
    </Stack>
  );
}`,
    },
  ],
});
