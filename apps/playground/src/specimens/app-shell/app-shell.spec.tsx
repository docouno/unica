import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellRailItem,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
  Box,
  Input,
  NavItem,
  NavList,
  PropertyRow,
  Text,
} from '@docouno/unica';
import { BookOpenIcon, MagnifyingGlassIcon } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { defineComponent } from '../../workbench/types.js';
import type { ComponentValues, PreviewProps, PropSchema } from '../../workbench/types.js';
import { choice, eventProp, toggle } from '../control-props.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  DrawerLayouts,
  NavigationStates,
  ResponsiveShell,
  Properties,
  SaveStates,
  SaveStateGallery,
  LayoutExamples,
} from './app-shell.examples.js';
import { Documents } from './document-workspace.js';
import { InspectorFormExample } from './inspector-form.js';
import { DocumentReader } from './document-reader.js';
import readerSource from './document-reader.tsx?raw';
import { ResearchWorkspace } from './research-workspace.js';
import workspaceSource from './research-workspace.tsx?raw';
import navigationSource from './use-research-navigation.tsx?raw';

function slot<const Name extends string>(
  group: string,
  value: Name,
  label: string,
  code: string,
  description: string,
) {
  return {
    kind: 'slot',
    group,
    publicType: 'ReactNode',
    default: 'none',
    description,
    choices: [
      { value: 'none', label: 'Empty' },
      { value, label, code },
    ],
  } as const;
}

function dockAuthority(side: string) {
  return {
    kind: 'slot',
    group: 'Stage · docks',
    publicType: 'boolean',
    default: 'local',
    choices: [
      { value: 'local', label: 'Locally managed', code: 'undefined' },
      { value: 'visible', label: 'Owner keeps open', code: 'false' },
      { value: 'hidden', label: 'Owner keeps collapsed', code: 'true' },
    ],
    description: `Control the desktop ${side} dock. The owner in this example logs proposals and holds the supplied value.`,
  } as const;
}

const topCode =
  '<AppShellTopRail><Input aria-label="Search workspace" type="search" dir="auto" size="s" iconLeft={MagnifyingGlassIcon} /></AppShellTopRail>';
const railCode = `<AppShellLeftRail aria-label="Workspace sections">
        <AppShellRailItem icon={BookOpenIcon} label="Library" active onClick={activate} />
      </AppShellLeftRail>`;
const navCode =
  '<AppShellAside title="Documents"><NavList label="Collections" onActivate={activate}><NavItem value="research" label="Research notes" /></NavList></AppShellAside>';
const inspectorCode =
  '<AppShellAside title="Inspector"><PropertyRow label="Owner">Research team</PropertyRow></AppShellAside>';
const headerCode = '<AppShellHeader>Research library</AppShellHeader>';
const subbarCode = '<AppShellSubbar>Document view</AppShellSubbar>';

const props = {
  topRail: slot(
    'AppShell · rails',
    'search',
    'Search',
    topCode,
    'Optional tools and identity along the top edge.',
  ),
  leftRail: slot(
    'AppShell · rails',
    'rail',
    'Destinations',
    railCode,
    'Workspace destinations in the rail and in compact Navigation.',
  ),
  scrollMode: choice(
    'AppShell · geometry',
    'Contained mode gives the canvas its own scrollbar and requires a bounded shell height.',
    ['document', 'contained'],
    'document',
  ),
  messages: {
    kind: 'slot',
    group: 'AppShell · labels',
    default: 'standard',
    publicType: 'Partial<AppShellMessages>',
    description:
      'Override individual built-in labels. Focus the skip link to read the custom command.',
    choices: [
      { value: 'standard', label: 'Standard labels', code: 'undefined' },
      {
        value: 'library',
        label: 'Library skip command',
        code: '{ skipToContent: "Skip to library" }',
      },
    ],
  },
  header: {
    ...slot(
      'Stage · content',
      'heading',
      'Heading',
      headerCode,
      'Header content or a controls-only row when docks need it.',
    ),
    default: 'heading',
  },
  subbar: slot(
    'Stage · content',
    'view',
    'View details',
    subbarCode,
    'A row for filters or related tools below the header.',
  ),
  navigation: slot(
    'Stage · content',
    'documents',
    'Documents',
    navCode,
    'Navigation aside on the logical start edge.',
  ),
  inspector: slot(
    'Stage · content',
    'properties',
    'Properties',
    inspectorCode,
    'Properties on the logical end edge.',
  ),
  children: {
    kind: 'string',
    group: 'Stage · canvas',
    default: 'Interview notes and findings',
    description: 'Contents of the canvas inside AppShellStage.',
  },
  canvasAs: choice(
    'Stage · canvas',
    'Standalone pages can use a main landmark. This Workbench starts with a named section and shows the main variant in its own document.',
    ['main', 'section'],
    'section',
  ),
  canvasLabel: {
    kind: 'string',
    group: 'Stage · canvas',
    default: 'Research workspace',
    description: 'Accessible name for this preview’s section inside the Workbench.',
  },
  navigationCollapsed: dockAuthority('navigation'),
  inspectorCollapsed: dockAuthority('inspector'),
  compactPanel: {
    kind: 'slot',
    group: 'Stage · docks',
    publicType: 'AppShellPanel | null',
    default: 'local',
    choices: [
      { value: 'local', label: 'Locally managed', code: 'undefined' },
      { value: 'closed', label: 'Owner keeps closed', code: 'null' },
      { value: 'navigation', label: 'Owner requests navigation', code: '"navigation"' },
      { value: 'inspector', label: 'Owner requests inspector', code: '"inspector"' },
    ],
    description:
      'Control a compact panel in its own preview viewport. The owner holds the selected value; docked or missing panels stay closed.',
  },
  defaultNavigationCollapsed: toggle('Stage · docks', 'Start with the navigation dock collapsed.'),
  defaultInspectorCollapsed: toggle('Stage · docks', 'Start with the inspector dock collapsed.'),
  floatingHeader: toggle(
    'Stage · content',
    'Float the header over its scrolling region with scroll-progressive chrome.',
  ),
  navigationResizable: toggle(
    'Stage · docks',
    'Allow resizing the desktop navigation dock along its inner seam.',
  ),
  inspectorResizable: toggle(
    'Stage · docks',
    'Allow resizing the desktop inspector dock along its inner seam.',
  ),
  onNavigationCollapsedChange: eventProp(
    'Receives each proposed desktop navigation change.',
    '(next) => console.log(next)',
  ),
  onInspectorCollapsedChange: eventProp(
    'Receives each proposed desktop inspector change.',
    '(next) => console.log(next)',
  ),
  onCompactPanelChange: eventProp(
    'Receives compact open and close requests.',
    '(next) => console.log(next)',
  ),
} as const satisfies PropSchema;

type FrameValues = ComponentValues<typeof props>;

function collapse(value: FrameValues['navigationCollapsed']): boolean | undefined {
  return value === 'local' ? undefined : value === 'hidden';
}

function Preview({ ctx, values }: PreviewProps & { readonly values: FrameValues }) {
  const [revision, setRevision] = useState(0);
  function activate(): void {
    setRevision((n) => n + 1);
  }
  const workspace = (
    <AppShell
      {...ctx.subject}
      style={values.scrollMode === 'contained' ? { blockSize: 320 } : { minBlockSize: 320 }}
      scrollMode={values.scrollMode}
      messages={values.messages === 'library' ? { skipToContent: 'Skip to library' } : undefined}
      topRail={
        values.topRail === 'search' && (
          <AppShellTopRail>
            <Input
              aria-label="Search workspace"
              type="search"
              dir="auto"
              size="s"
              iconLeft={MagnifyingGlassIcon}
            />
          </AppShellTopRail>
        )
      }
      leftRail={
        values.leftRail === 'rail' && (
          <AppShellLeftRail aria-label="Workspace sections">
            <AppShellRailItem icon={BookOpenIcon} label="Library" active onClick={activate} />
          </AppShellLeftRail>
        )
      }
    >
      <AppShellStage
        key={`${values.defaultNavigationCollapsed}-${values.defaultInspectorCollapsed}`}
        canvasAs={values.canvasAs}
        canvasLabel={values.canvasLabel}
        floatingHeader={values.floatingHeader}
        navigationResizable={values.navigationResizable}
        inspectorResizable={values.inspectorResizable}
        compactPanel={
          values.compactPanel === 'local'
            ? undefined
            : values.compactPanel === 'closed'
              ? null
              : values.compactPanel
        }
        navigationKey={revision}
        navigation={
          values.navigation === 'documents' && (
            <AppShellAside title="Documents">
              <NavList label="Collections" onActivate={activate}>
                <NavItem value="research" label="Research notes" />
              </NavList>
            </AppShellAside>
          )
        }
        inspector={
          values.inspector === 'properties' && (
            <AppShellAside title="Inspector">
              <PropertyRow label="Owner">Research team</PropertyRow>
            </AppShellAside>
          )
        }
        header={values.header === 'heading' && <AppShellHeader>Research library</AppShellHeader>}
        subbar={values.subbar === 'view' && <AppShellSubbar>Document view</AppShellSubbar>}
        navigationCollapsed={collapse(values.navigationCollapsed)}
        inspectorCollapsed={collapse(values.inspectorCollapsed)}
        defaultNavigationCollapsed={values.defaultNavigationCollapsed}
        defaultInspectorCollapsed={values.defaultInspectorCollapsed}
        onNavigationCollapsedChange={ctx.action('onNavigationCollapsedChange')}
        onInspectorCollapsedChange={ctx.action('onInspectorCollapsedChange')}
        onCompactPanelChange={ctx.action('onCompactPanelChange')}
      >
        <Box padding={16}>
          <Text>{values.children}</Text>
        </Box>
      </AppShellStage>
    </AppShell>
  );
  if (
    values.canvasAs === 'main' ||
    values.compactPanel === 'navigation' ||
    values.compactPanel === 'inspector'
  ) {
    return (
      <OverlayExampleFrame ctx={ctx} title="Workspace preview" height={320} modal>
        {workspace}
      </OverlayExampleFrame>
    );
  }
  return workspace;
}

function snippet(v: FrameValues): string {
  const ui = ['AppShell', 'AppShellStage', 'Box', 'Text'];
  const icons: string[] = [];
  const root: string[] = [];
  const stage = [`canvasAs="${v.canvasAs}"`, `canvasLabel={${JSON.stringify(v.canvasLabel)}}`];
  if (v.scrollMode === 'contained') {
    root.push('scrollMode="contained"', 'style={{ blockSize: 320 }}');
  }
  if (v.messages === 'library') {
    root.push('messages={{ skipToContent: "Skip to library" }}');
  }
  if (v.topRail === 'search') {
    ui.push('AppShellTopRail', 'Input');
    icons.push('MagnifyingGlassIcon');
    root.push(`topRail={${topCode}}`);
  }
  if (v.leftRail === 'rail') {
    ui.push('AppShellLeftRail', 'AppShellRailItem');
    icons.push('BookOpenIcon');
    root.push(`leftRail={${railCode}}`);
  }
  if (v.header === 'heading') {
    ui.push('AppShellHeader');
    stage.push(`header={${headerCode}}`);
  }
  if (v.subbar === 'view') {
    ui.push('AppShellSubbar');
    stage.push(`subbar={${subbarCode}}`);
  }
  if (v.navigation !== 'none') {
    ui.push('AppShellAside', 'NavItem', 'NavList');
    stage.push(`navigation={${navCode}}`);
  }
  if (v.inspector !== 'none') {
    ui.push('AppShellAside', 'PropertyRow');
    stage.push(`inspector={${inspectorCode}}`);
  }
  for (const [key, val] of [
    ['navigationCollapsed', v.navigationCollapsed],
    ['inspectorCollapsed', v.inspectorCollapsed],
  ] as const) {
    if (val !== 'local') {
      stage.push(`${key}={${val === 'hidden'}}`);
    }
  }
  if (v.compactPanel !== 'local') {
    stage.push(
      v.compactPanel === 'closed' ? 'compactPanel={null}' : `compactPanel="${v.compactPanel}"`,
    );
  }
  if (v.defaultNavigationCollapsed) {
    stage.push('defaultNavigationCollapsed');
  }
  if (v.defaultInspectorCollapsed) {
    stage.push('defaultInspectorCollapsed');
  }
  if (v.floatingHeader) {
    stage.push('floatingHeader');
  }
  if (v.navigationResizable) {
    stage.push('navigationResizable');
  }
  if (v.inspectorResizable) {
    stage.push('inspectorResizable');
  }
  const imports = [
    "import '@docouno/unica/styles.css';",
    `import { ${[...new Set(ui)].sort().join(', ')} } from '@docouno/unica';`,
  ];
  if (icons.length) {
    imports.push(`import { ${icons.sort().join(', ')} } from '@phosphor-icons/react/ssr';`);
  }
  const interactive = v.leftRail === 'rail' || v.navigation !== 'none';
  if (interactive) {
    imports.push("import { useState } from 'react';");
    stage.push('navigationKey={revision}');
  }
  stage.push(
    'onNavigationCollapsedChange={(next) => console.log(next)}',
    'onInspectorCollapsedChange={(next) => console.log(next)}',
    'onCompactPanelChange={(next) => console.log(next)}',
  );
  return `${imports.join('\n')}

export function Workspace() {${interactive ? '\n  const [revision, setRevision] = useState(0);\n  const activate = () => setRevision((n) => n + 1);' : ''}
  return (
    <AppShell${root.length ? ' ' + root.join('\n      ') : ''}>
      <AppShellStage ${stage.join('\n        ')}>
        <Box padding={16}><Text>{${JSON.stringify(v.children)}}</Text></Box>
      </AppShellStage>
    </AppShell>
  );
}`;
}

export default defineComponent({
  id: 'app-shell',
  title: 'AppShell & navigation',
  category: 'Layout',
  status: 'UI',
  componentName: 'AppShell',
  summary: 'Workspace chrome, document navigation, inspectors and in-canvas actions.',
  form: 'inline',
  props,
  constraints: [
    {
      kind: 'forbidden',
      when: { canvasAs: 'section' },
      affects: [{ key: 'canvasLabel', value: '' }],
      reason: 'A section used as the canvas inside another main landmark needs an accessible name.',
    },
    {
      kind: 'ignored',
      when: { navigation: 'none' },
      affects: ['navigationCollapsed', 'defaultNavigationCollapsed', 'navigationResizable'],
      reason: 'A navigation dock requires a navigation aside.',
    },
    {
      kind: 'ignored',
      when: { inspector: 'none' },
      affects: ['inspectorCollapsed', 'defaultInspectorCollapsed', 'inspectorResizable'],
      reason: 'An inspector dock requires an inspector aside.',
    },
    {
      kind: 'ignored',
      when: { compactPanel: 'inspector', inspector: 'none' },
      affects: ['compactPanel'],
      reason: 'Opening Inspector requires an inspector slot.',
    },
    {
      kind: 'ignored',
      when: { compactPanel: 'navigation', navigation: 'none', leftRail: 'none' },
      affects: ['compactPanel'],
      reason: 'Opening Navigation requires a navigation aside or a compact rail.',
    },
    ...(['hidden', 'visible'] as const).flatMap((value) => [
      {
        kind: 'precedence' as const,
        when: { navigationCollapsed: value },
        affects: ['defaultNavigationCollapsed'],
        reason: 'The application owns the navigation dock while its collapsed prop is set.',
      },
      {
        kind: 'precedence' as const,
        when: { inspectorCollapsed: value },
        affects: ['defaultInspectorCollapsed'],
        reason: 'The application owns the inspector dock while its collapsed prop is set.',
      },
    ]),
  ],
  render: Preview,
  code: snippet,
  states: [
    {
      id: 'rails',
      title: 'Top and side rails',
      rows: 'leftRail',
      cols: 'topRail',
      fixed: { navigation: 'none', inspector: 'none' },
    },
    {
      id: 'asides',
      title: 'Navigation and inspector',
      caption:
        'These cells show compact panel entry points. Responsive shell shows both desktop docks.',
      rows: 'navigation',
      cols: 'inspector',
      fixed: { topRail: 'none', leftRail: 'none' },
    },
  ],
  cases: [
    {
      id: 'inspector-form',
      title: 'Validate a field in the inspector',
      mode: 'live',
      kind: 'behavior',
      caption:
        'Save the form with an empty required field. The workspace reveals Inspector and focuses the field so you can correct it and submit again.',
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Inspector validation" height={520} modal>
          <InspectorFormExample />
        </OverlayExampleFrame>
      ),
    },
    {
      id: 'navigation',
      title: 'Rail, NavList and TreeView',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Select a destination or open a branch. In the tree, arrows move focus and Enter selects.',
      render: withOverlaySurface(NavigationStates, 'border-box'),
    },
    {
      id: 'documents',
      title: 'Open documents',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Switch documents, close a clean or dirty item, and use the full list when the strip overflows.',
      render: withOverlaySurface(Documents, 'border-box'),
    },
    {
      id: 'responsive',
      title: 'Responsive shell',
      kind: 'behavior',
      mode: 'live',
      caption:
        'At 1280px, hide Inspector from inside its header and reopen it from the workspace header. Navigation stays at the start of the workspace header. At 768px, the labeled buttons open sheets.',
      render: ResponsiveShell,
    },
    {
      id: 'drawer-layouts',
      title: 'Open navigation and inspector',
      kind: 'surface',
      mode: 'live',
      caption:
        'Each compact workspace opens one panel in its own viewport. The inspector places Close alongside its title. Close the panel, then reopen it from the workspace header.',
      render: DrawerLayouts,
    },
    {
      id: 'properties',
      title: 'Settings and property rows',
      kind: 'content',
      mode: 'live',
      caption:
        'Compare an editable setting with a managed value. Edit the workspace alias to see its validation state change.',
      render: withOverlaySurface(Properties, 'border-box'),
    },
    {
      id: 'save',
      title: 'Save, discard and retry',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Edit the workspace name and save or discard the draft. A failed save keeps the draft available for retry.',
      controls: { fail: { kind: 'boolean', label: 'Simulate a save failure', default: false } },
      reset: true,
      render: SaveStates,
    },
    {
      id: 'save-states',
      title: 'Save bar states',
      kind: 'content',
      mode: 'pinned',
      caption: 'Compare the message, available actions and progress feedback for each save state.',
      render: SaveStateGallery,
    },
    {
      id: 'layout',
      title: 'Layout primitives',
      kind: 'content',
      mode: 'pinned',
      caption:
        'Resize the browser to see responsive track and spacing steps. Use the frame width to check content fit.',
      render: LayoutExamples,
    },
  ],
  compositions: [
    {
      id: 'topologies',
      title: 'Composable workspace topologies',
      mode: 'live',
      caption:
        'Switch layouts to see which regions reserve space for the canvas. At compact widths, open Navigation or Inspector to inspect the same content.',
      controls: {
        layout: {
          kind: 'enum',
          label: 'Layout',
          default: 'l-shaped',
          choices: [
            { value: 'l-shaped', label: 'Top rail, side rail and navigation' },
            { value: 'classic', label: 'Side rail, navigation and inspector' },
            { value: 'asides', label: 'Navigation and inspector' },
            { value: 'rail', label: 'Side rail only' },
            { value: 'standalone', label: 'Standalone canvas' },
          ],
        },
      },
      render: ({ ctx }) => {
        const layout = ctx.story?.controls.layout;
        return (
          <ResearchWorkspace
            shellProps={ctx.subject}
            layout={typeof layout === 'string' ? layout : 'l-shaped'}
          />
        );
      },
      code: workspaceSource.replace(
        "import { useResearchNavigation } from './use-research-navigation.js';",
        navigationSource.trim(),
      ),
    },
    {
      id: 'reader',
      title: 'Read open documents',
      mode: 'live',
      caption:
        'Choose a document in the top rail. Its title and reading pane follow the selection.',
      render: ({ ctx }) => <DocumentReader shellProps={ctx.subject} />,
      code: readerSource,
    },
  ],
});
