import { createRef } from 'react';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellRailItem,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
  Avatar,
  Icon,
  defineGlyph,
} from '../src/index.js';
import type {
  AppShellAsideProps,
  AppShellMessages,
  AppShellRailItemProps,
  AppShellStageProps,
  PanelResizeDetail,
  PanelResizeSource,
} from '../src/server.js';

const glyph = defineGlyph(() => null);
const canvas = createRef<HTMLElement>();
const stage = createRef<HTMLDivElement>();
const related = createRef<HTMLElement>();
const railButton = createRef<HTMLButtonElement>();
const railLink = createRef<HTMLAnchorElement>();

const messages: Partial<AppShellMessages> = {
  resizeNavigation: 'Resize sidebar',
  resizeInspector: 'Resize inspector',
};

const asideProps: AppShellAsideProps = {
  title: 'Explorer',
  floatingHeader: true,
  ref: related,
};

const railItemButton: AppShellRailItemProps = {
  leading: <Avatar size="xs" name="Workspace member" alt="" />,
  label: 'Home',
  shortcut: '⌘1',
  active: true,
  badge: 3,
  mode: undefined,
  tooltipSide: 'end',
  ref: railButton,
};

const railItemLink: AppShellRailItemProps = {
  leading: <Icon icon={glyph} usage="slot" size="m" />,
  label: 'Settings',
  asChild: true,
  active: false,
  ref: railLink,
  children: <a href="/settings" />,
};

const config: AppShellStageProps = {
  ref: stage,
  canvasRef: canvas,
  canvasLabel: 'Notebook',
  canvasAs: 'section',
  floatingHeader: true,
  compactPanel: null,
  navigationKey: 3,
  navigationCollapsed: false,
  onNavigationCollapsedChange: (collapsed) => collapsed satisfies boolean,
  navigationResizable: true,
  navigationWidth: 260,
  defaultNavigationWidth: 243,
  navigationMinWidth: 200,
  navigationMaxWidth: 420,
  onNavigationWidthChange: (width, detail) => {
    width satisfies number;
    detail satisfies PanelResizeDetail;
    detail.min satisfies number;
    detail.max satisfies number;
    detail.source satisfies PanelResizeSource;
  },
  onNavigationResizeEnd: (width, detail) => {
    width satisfies number;
    detail.source satisfies 'pointer' | 'keyboard' | 'reset';
  },
  inspectorResizable: true,
  inspectorWidth: undefined,
  defaultInspectorWidth: 296,
  inspectorMinWidth: 240,
  inspectorMaxWidth: 480,
  onInspectorWidthChange: (width, detail) => {
    width satisfies number;
    detail.source satisfies 'pointer' | 'keyboard' | 'reset';
  },
  onInspectorResizeEnd: (width, detail) => {
    width satisfies number;
    detail.source satisfies 'pointer' | 'keyboard' | 'reset';
  },
  onCompactPanelChange: (side) => side satisfies 'navigation' | 'inspector' | null,
  navigation: <AppShellAside {...asideProps}>Pages</AppShellAside>,
  header: <AppShellHeader actions={<button>Publish</button>}>Current page</AppShellHeader>,
  subbar: <AppShellSubbar>Review</AppShellSubbar>,
  children: 'Document',
};

<AppShell
  scrollMode="contained"
  messages={messages}
  ref={createRef<HTMLDivElement>()}
  topRail={
    <AppShellTopRail ref={related} brand="Workspace">
      Search
    </AppShellTopRail>
  }
  leftRail={
    <AppShellLeftRail aria-label="Destinations">
      <AppShellRailItem {...railItemButton} />
      <AppShellRailItem {...railItemLink} />
    </AppShellLeftRail>
  }
>
  <AppShellStage {...config} />
</AppShell>;

// @ts-expect-error The scroll owner is either the page or the bounded canvas.
<AppShell scrollMode="viewport">
  <AppShellStage>Text</AppShellStage>
</AppShell>;
// @ts-expect-error Canvas supports the page main and named embedded sections.
<AppShellStage canvasAs="article">Text</AppShellStage>;
// @ts-expect-error Open panels use the two named stage slots.
<AppShellStage compactPanel="bottom">Text</AppShellStage>;
// @ts-expect-error Dock and sheet materials come from the theme.
<AppShellAside title="Explorer" appearance="glass">
  Pages
</AppShellAside>;
// @ts-expect-error Global destinations must have a navigation landmark name.
<AppShellLeftRail>
  <a href="/home">Home</a>
</AppShellLeftRail>;
// @ts-expect-error AppShellRailItem requires a React element when asChild is true.
<AppShellRailItem leading={<Icon icon={glyph} usage="slot" size="m" />} label="Bad" asChild>
  Plain text
</AppShellRailItem>;
// @ts-expect-error AppShellRailItem native branch requires a button ref.
<AppShellRailItem
  leading={<Icon icon={glyph} usage="slot" size="m" />}
  label="Bad ref"
  ref={createRef<HTMLAnchorElement>()}
/>;

// @ts-expect-error A rail button requires a leading element.
<AppShellRailItem label="Home" />;
// @ts-expect-error A rail link also requires a leading element.
<AppShellRailItem label="Home" asChild>
  <a href="/home" />
</AppShellRailItem>;
// @ts-expect-error Glyph sources belong to Icon, never to the rail item.
<AppShellRailItem {...railItemButton} icon={glyph} />;
// @ts-expect-error The slotted branch has the same single leading slot.
<AppShellRailItem {...railItemLink} icon={glyph} />;
// @ts-expect-error The slotted destination forwards an anchor ref.
<AppShellRailItem {...railItemLink} ref={railButton} />;
// @ts-expect-error A leading slot requires a rendered element.
<AppShellRailItem label="Home" leading={glyph} />;
