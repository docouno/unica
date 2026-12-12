import { defineComponent } from '../../workbench/types.js';
import { RailLeadingStudy } from './rail-leading.examples.js';
import { choice } from '../control-props.js';
import { RailFrame, RailItemsExample } from './workspace-rail.examples.js';

export default defineComponent({
  id: 'workspace-rail',
  title: 'Workspace Rail',
  category: 'Workspace',
  status: 'UI',
  componentName: 'AppShellLeftRail',
  summary: 'Workspace destinations in the icon rail and compact Navigation.',
  preview: { fitViewport: true },
  props: {
    mode: {
      ...choice(
        'AppShellRailItem',
        'Render an icon trigger or a labelled navigation row.',
        ['rail', 'navigation'],
        'rail',
      ),
      demo: true,
    },
  },
  render: ({ ctx, values }) => <RailItemsExample ctx={ctx} mode={values.mode} />,
  code: ({ mode }) => `import { BookOpenIcon, GearSixIcon } from '@phosphor-icons/react/ssr';

<AppShellLeftRail aria-label="Workspace sections">
  <AppShellRailItem leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />} label="Library" mode="${mode}" active asChild>
    <a href="/library" />
  </AppShellRailItem>
  <AppShellRailItem leading={<Icon icon={GearSixIcon} usage="slot" size="m" />} label="Preferences" mode="${mode}" asChild>
    <a href="/preferences" />
  </AppShellRailItem>
</AppShellLeftRail>`,
  cases: [
    {
      id: 'icon-items',
      title: 'Icon rail',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Hover or focus a destination to see its label. Choose a destination to make it current.',
      render: ({ ctx }) => <RailItemsExample ctx={ctx} mode="rail" />,
    },
    {
      id: 'compact-destinations',
      title: 'Compact destinations',
      kind: 'behavior',
      mode: 'live',
      caption:
        'At 360 px, open Navigation. The rail items become labelled rows. Choose a different destination to close the panel.',
      render: ({ ctx }) => <RailFrame ctx={ctx} grouped={false} />,
    },
    {
      id: 'rail-leading',
      title: 'Leading slot in the workspace rail',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Use a wide preview to compare the Library icon and Account avatar. At compact widths open Navigation and expand Workspace sections to reach the same Account action.',
      controls: { portrait: { kind: 'boolean', label: 'Use a portrait', default: false } },
      render: ({ ctx }) => <RailLeadingStudy ctx={ctx} />,
    },
    {
      id: 'rail-leading-sheet',
      title: 'Leading slot in the Navigation sheet',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Open Account in this rail-only sheet. Escape closes Account details first and then closes Navigation.',
      render: ({ ctx }) => <RailLeadingStudy ctx={ctx} sheet />,
    },
  ],
  compositions: [
    {
      id: 'library-navigation',
      title: 'Rail with library navigation',
      mode: 'live',
      caption:
        'At 360 px, open Navigation and expand Workspace sections to find the rail destinations above the library list.',
      render: ({ ctx }) => <RailFrame ctx={ctx} grouped />,
      code: `import { BookOpenIcon, HouseIcon } from '@phosphor-icons/react/ssr';
import { AppShell, AppShellAside, AppShellLeftRail, AppShellRailItem, AppShellStage, Icon, NavItem, NavList } from '@docouno/unica';

export function LibraryFrame() {
  return (
    <AppShell leftRail={
      <AppShellLeftRail aria-label="Workspace sections">
        <AppShellRailItem leading={<Icon icon={HouseIcon} usage="slot" size="m" />} label="Home" asChild><a href="/home" /></AppShellRailItem>
        <AppShellRailItem leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />} label="Library" active asChild><a href="/library" /></AppShellRailItem>
      </AppShellLeftRail>
    }>
      <AppShellStage navigation={
        <AppShellAside title="Library">
          <NavList aria-label="Library views" defaultValue="recent">
            <NavItem value="recent" label="Recent documents" href="/library" />
            <NavItem value="shared" label="Shared with me" href="/library/shared" />
          </NavList>
        </AppShellAside>
      }>
        <h1>Library</h1>
      </AppShellStage>
    </AppShell>
  );
}`,
    },
    {
      id: 'account-leading',
      title: 'Account avatar and popover',
      mode: 'live',
      caption:
        'Focus Account to see the tooltip. Press Enter to open account details. Use Close or Escape to return.',
      render: ({ ctx }) => <RailLeadingStudy ctx={ctx} />,
      code: `import { BookOpenIcon } from '@phosphor-icons/react/ssr';
import { AppShellLeftRail, AppShellRailItem, Avatar, Icon, Popover, PopoverClose, PopoverContent, PopoverHeader, PopoverTrigger, Text } from '@docouno/unica';

<AppShellLeftRail aria-label="Workspace sections" footer={(mode) => (
  <Popover>
    <PopoverTrigger asChild>
      <AppShellRailItem label="Account"
        leading={<Avatar size="xs" name="Release engineer" alt="" />} />
    </PopoverTrigger>
    <PopoverContent size="s" width="s" side={mode === 'rail' ? 'end' : 'bottom'} align="start" aria-label="Account details">
      <PopoverHeader>
        <Text size="body-s" weight="semibold">Release engineer</Text>
        <Text size="caption-l" color="secondary">Workspace member</Text>
        <PopoverClose />
      </PopoverHeader>
    </PopoverContent>
  </Popover>
)}>
  <AppShellRailItem asChild label="Library" leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />}>
    <a href="?item=03-document-collection" />
  </AppShellRailItem>
</AppShellLeftRail>`,
    },
  ],
});
