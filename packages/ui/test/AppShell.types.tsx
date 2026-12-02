import { createRef } from 'react';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
} from '../src/index.js';
import type { AppShellStageProps } from '../src/server.js';

const canvas = createRef<HTMLElement>();
const stage = createRef<HTMLDivElement>();
const related = createRef<HTMLElement>();
const config: AppShellStageProps = {
  ref: stage,
  canvasRef: canvas,
  canvasLabel: 'Notebook',
  canvasAs: 'section',
  compactPanel: null,
  navigationKey: 3,
  navigationCollapsed: false,
  onNavigationCollapsedChange: (collapsed) => collapsed satisfies boolean,
  onCompactPanelChange: (side) => side satisfies 'navigation' | 'inspector' | null,
  navigation: (
    <AppShellAside title="Explorer" ref={related}>
      Pages
    </AppShellAside>
  ),
  header: <AppShellHeader actions={<button>Publish</button>}>Current page</AppShellHeader>,
  subbar: <AppShellSubbar>Review</AppShellSubbar>,
  children: 'Document',
};

<AppShell
  scrollMode="contained"
  ref={createRef<HTMLDivElement>()}
  topRail={
    <AppShellTopRail ref={related} brand="Workspace">
      Search
    </AppShellTopRail>
  }
  leftRail={
    <AppShellLeftRail aria-label="Destinations">
      {(mode) => <a href="/">{mode === 'rail' ? '⌂' : 'Home'}</a>}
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
