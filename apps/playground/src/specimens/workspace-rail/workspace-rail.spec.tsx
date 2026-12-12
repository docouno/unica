import { defineComponent } from '../../workbench/types.js';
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
  <AppShellRailItem icon={BookOpenIcon} label="Library" mode="${mode}" active asChild>
    <a href="/library" />
  </AppShellRailItem>
  <AppShellRailItem icon={GearSixIcon} label="Preferences" mode="${mode}" asChild>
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
import { AppShell, AppShellAside, AppShellLeftRail, AppShellRailItem, AppShellStage, NavItem, NavList } from '@docouno/unica';

export function LibraryFrame() {
  return (
    <AppShell leftRail={
      <AppShellLeftRail aria-label="Workspace sections">
        <AppShellRailItem icon={HouseIcon} label="Home" asChild><a href="/home" /></AppShellRailItem>
        <AppShellRailItem icon={BookOpenIcon} label="Library" active asChild><a href="/library" /></AppShellRailItem>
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
  ],
});
