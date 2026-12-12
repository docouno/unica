import { SectionLayout } from '@docouno/unica';
import { defineComponent } from '../../workbench/types.js';
import { choice, toggle } from '../control-props.js';
import { Profile, SectionNavigation } from '../section-layout/section-layout.examples.js';
import { profileCode } from '../section-layout/sections.js';
import { destinationCode, groupLabel, libraryHref, libraryTitle } from './destinations.js';
import { DestinationTiles, TileLanding } from './nav-tile.examples.js';

const destinations = ['library', 'notifications', 'access'] as const;

export default defineComponent({
  id: 'nav-tile',
  title: 'NavTileGroup & NavTile',
  componentName: 'NavTileGroup',
  category: 'Navigation',
  status: 'UI',
  summary:
    'Compact links with a passive icon, optional details, and an application-owned current destination.',
  props: {
    label: {
      kind: 'string',
      group: 'NavTileGroup',
      default: groupLabel,
      description: 'Accessible name for the navigation landmark. The label is visually hidden.',
    },
    compact: {
      ...choice(
        'NavTileGroup',
        'Keep a short row together and choose which supporting slot stays visible at narrow widths.',
        ['none', 'leading', 'detail'],
        'none',
      ),
      publicType: "'leading' | 'detail'",
    },
    title: {
      kind: 'string',
      group: 'First NavTile',
      default: libraryTitle,
      description: 'Visible link name. A blank sample falls back to Library.',
    },
    leading: {
      kind: 'slot',
      publicType: 'ReactElement',
      group: 'First NavTile',
      default: 'BooksIcon',
      choices: [
        { value: 'BooksIcon', label: 'Books' },
        { value: 'FileTextIcon', label: 'File' },
      ],
      description: 'Decorative artwork at the start of the tile.',
    },
    href: {
      kind: 'enum',
      publicType: 'string',
      group: 'First NavTile',
      default: libraryHref,
      choices: [
        { value: libraryHref, label: 'Document collection' },
        { value: '?item=02-workspace-overview', label: 'Workspace overview' },
      ],
      description: 'Pass the address to NavTile or directly to the anchor when using asChild.',
    },
    asChild: toggle(
      'First NavTile',
      'Delegate the link to a child that forwards anchor props, children and ref.',
    ),
    detail: {
      kind: 'slot',
      group: 'NavTile',
      default: 'descriptions',
      choices: [{ value: 'none' }, { value: 'descriptions', label: 'Descriptions' }],
      description: 'Supporting text describes the link without changing its name.',
    },
    current: {
      ...choice(
        'Preview',
        'Set aria-current="page" on the matching link.',
        ['none', ...destinations],
        'library',
      ),
      demo: true,
    },
  },
  render: ({ ctx, values }) => <DestinationTiles ctx={ctx} {...values} />,
  code: (values) => `import { Icon, NavTile, NavTileGroup } from '@docouno/unica';
import { ${values.leading}, BellIcon, ShieldCheckIcon } from '@phosphor-icons/react/ssr';

${destinationCode(values)}`,
  states: [
    {
      id: 'current',
      title: 'Current destination and supporting text',
      rows: 'current',
      cols: 'detail',
    },
  ],
  cases: [
    {
      id: 'short-row',
      title: 'Short navigation with limited room',
      kind: 'behavior',
      mode: 'live',
      width: 360,
      compareSurfaces: true,
      caption:
        'Choose which supporting slot stays visible. Access has no detail and keeps its icon in both modes.',
      controls: {
        compact: {
          kind: 'enum',
          label: 'Keep visible',
          default: 'leading',
          choices: ['leading', 'detail'],
        },
      },
      render: ({ ctx }) => (
        <DestinationTiles
          ctx={ctx}
          compact={ctx.story?.controls.compact === 'detail' ? 'detail' : 'leading'}
          current="notifications"
        />
      ),
    },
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
        <DestinationTiles
          ctx={ctx}
          current={ctx.story?.controls.current ?? 'library'}
          title="Library and engineering documentation"
        />
      ),
    },
  ],
  compositions: [
    {
      id: 'directory',
      title: 'An entry point for workspace destinations',
      mode: 'live',
      render: TileLanding,
      code: `<>
        <Title as="h2" size="heading-m">Workspace directory</Title>
        <Text size="body-s" color="secondary">Choose a destination to continue.</Text>
        ${destinationCode({})}
      </>`,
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
      code: `<>${destinationCode({ current: 'notifications' })}${profileCode(true)}</>`,
    },
  ],
});
