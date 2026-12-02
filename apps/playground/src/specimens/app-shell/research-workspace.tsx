import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
  Box,
  Input,
  Text,
} from '@docouno/unica';
import '@docouno/unica/styles.css';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/ssr';
import { useResearchNavigation } from './use-research-navigation.js';

export function ResearchSearch() {
  return (
    <Input
      dir="auto"
      type="search"
      aria-label="Search workspace"
      placeholder="Search library…"
      style={{ inlineSize: 'min(100%, 352px)' }}
      size="s"
      iconLeft={MagnifyingGlassIcon}
    />
  );
}

export function ResearchWorkspace({ layout = 'l-shaped', shellProps = {} } = {}) {
  const showTop = layout === 'l-shaped';
  const showRail = showTop || layout === 'classic' || layout === 'rail';
  const showNavigation = showTop || layout === 'classic' || layout === 'asides';
  const showInspector = layout === 'classic' || layout === 'asides';
  const workspace = useResearchNavigation({ brand: !showTop });
  return (
    <AppShell
      {...shellProps}
      style={{ minBlockSize: 320 }}
      topRail={
        showTop && (
          <AppShellTopRail brand={workspace.badge}>
            <ResearchSearch />
          </AppShellTopRail>
        )
      }
      leftRail={showRail && workspace.rail}
    >
      <AppShellStage
        canvasAs="section"
        canvasLabel="Research workspace"
        navigationKey={workspace.revision}
        navigation={showNavigation && <AppShellAside title="Library">Research notes</AppShellAside>}
        inspector={
          showInspector && <AppShellAside title="Inspector">Shared with the team</AppShellAside>
        }
        header={<AppShellHeader>Research library</AppShellHeader>}
        subbar={showTop && <AppShellSubbar>Document view</AppShellSubbar>}
      >
        <Box padding={16}>
          <Text>
            {workspace.section === 'Library' ? 'Interview notes and findings' : workspace.section}
          </Text>
        </Box>
      </AppShellStage>
    </AppShell>
  );
}
