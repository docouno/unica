import { choice } from '../control-props.js';
import { SectionLayout } from '../../prototypes/section-layout/section-layout.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { DestinationTiles, TileLanding } from './nav-tile.examples.js';
import { Profile, SectionNavigation } from '../section-layout/section-layout.examples.js';

const destinations = ['library', 'notifications', 'access'] as const;

export default defineComponent({
  id: 'nav-tile',
  title: 'NavTileGroup & NavTile',
  componentName: 'NavTileGroup',
  category: 'Navigation',
  status: 'Proto',
  summary:
    'Compact links with a passive icon, optional details, and an application-owned current destination.',
  form: 'inline',
  props: {
    current: {
      ...choice(
        'Preview',
        'Set the current address from outside the group.',
        ['none', ...destinations],
        'library',
      ),
      demo: true,
    },
    details: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Show secondary text.',
    },
  },
  render: ({ ctx, values }) => (
    <DestinationTiles ctx={ctx} current={values.current} details={values.details} />
  ),
  code: (v) => `import { Icon } from '@docouno/unica';
import { BooksIcon } from '@phosphor-icons/react/ssr';
import { NavTile, NavTileGroup } from './nav-tile.proto.js';

<NavTileGroup label="Workspace destinations">
  <NavTile href="?item=03-document-collection"${v.current === 'library' ? ' aria-current="page"' : ''}
    leading={<Icon icon={BooksIcon} usage="slot" size="l" />} title="Library"${v.details ? ' detail="Published documents and runbooks"' : ''} />
</NavTileGroup>`,
  states: [
    {
      id: 'current',
      title: 'Current destination and supporting text',
      rows: 'current',
      cols: 'details',
    },
  ],
  cases: [
    {
      id: 'narrow',
      title: 'Native links in a narrow group',
      kind: 'behavior',
      mode: 'live',
      width: 390,
      compareSurfaces: true,
      caption:
        'Tab through each tile. Change the current destination from the frame toolbar and try opening a link in a new tab.',
      controls: {
        current: {
          kind: 'enum',
          label: 'Current destination',
          default: 'library',
          choices: ['none', ...destinations],
        },
      },
      render: ({ ctx }) => (
        <DestinationTiles ctx={ctx} current={ctx.story?.controls.current ?? 'library'} long />
      ),
    },
  ],
  compositions: [
    {
      id: 'directory',
      title: 'An entry point for workspace destinations',
      mode: 'live',
      render: TileLanding,
      code: '<><Title as="h2">Workspace directory</Title><NavTileGroup label="Workspace destinations"><NavTile href="?item=03-document-collection" leading={<Icon icon={BooksIcon} />} title="Library" /></NavTileGroup></>',
    },
    {
      id: 'local',
      title: 'Destinations above local settings navigation',
      mode: 'live',
      caption:
        'The tiles switch destinations. The links below jump to settings on the current page.',
      render: ({ ctx }) => (
        <div className="section-layout-study-stage">
          <DestinationTiles ctx={ctx} current="notifications" />
          <SectionLayout navigation={<SectionNavigation id={ctx.id} />}>
            <Profile id={ctx.id} />
          </SectionLayout>
        </div>
      ),
      code: '<><NavTileGroup label="Workspace destinations"><NavTile aria-current="page" href="/settings" leading={<Icon icon={BellIcon} />} title="Notifications" /></NavTileGroup><SectionLayout navigation={<NavList label="Workspace settings"><NavItem value="profile" href="#profile" label="Profile" /></NavList>}><SettingsSection id="profile" title="Profile" /></SectionLayout></>',
    },
  ],
});
