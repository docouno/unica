import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellRailItem,
  AppShellStage,
  Icon,
  NavItem,
  NavList,
  Text,
  Title,
} from '@docouno/unica';
import type { AppShellRailPresentation } from '@docouno/unica';
import { BookOpenIcon, GearSixIcon, HouseIcon } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewContext } from '../../workbench/types.js';
import '../shared/workspace-studies.css';

const destinations = [
  { label: 'Home', icon: HouseIcon },
  { label: 'Library', icon: BookOpenIcon },
  { label: 'Preferences', icon: GearSixIcon },
] as const;

type Destination = (typeof destinations)[number]['label'];

function RailItems({
  active,
  select,
  mode,
}: {
  readonly active: Destination;
  readonly select: (destination: Destination) => void;
  readonly mode?: AppShellRailPresentation;
}): ReactElement {
  return (
    <>
      {destinations.map(({ label, icon }) => (
        <AppShellRailItem
          key={label}
          leading={<Icon icon={icon} usage="slot" size="m" />}
          label={label}
          mode={mode}
          active={active === label}
          onClick={() => select(label)}
        />
      ))}
    </>
  );
}

export function RailItemsExample({
  mode,
  ctx,
}: {
  readonly mode: AppShellRailPresentation;
  readonly ctx: PreviewContext;
}): ReactElement {
  const [active, select] = useState<Destination>('Library');
  return (
    <div className="workspace-study-rail" data-mode={mode}>
      <AppShellLeftRail {...ctx.subject} aria-label="Workspace sections">
        <RailItems active={active} select={select} mode={mode} />
      </AppShellLeftRail>
    </div>
  );
}

export function RailFrame({
  ctx,
  grouped,
}: {
  readonly ctx: PreviewContext;
  readonly grouped: boolean;
}): ReactElement {
  const [active, select] = useState<Destination>('Library');
  return (
    <OverlayExampleFrame ctx={ctx} title="Workspace rail" height={grouped ? 400 : 360} modal>
      <AppShell
        scrollMode="contained"
        style={{ blockSize: '100%' }}
        leftRail={
          <AppShellLeftRail {...ctx.subject} aria-label="Workspace sections">
            <RailItems active={active} select={select} />
          </AppShellLeftRail>
        }
      >
        <AppShellStage
          canvasAs="section"
          canvasLabel="Workspace section"
          header={<AppShellHeader>Fieldwork</AppShellHeader>}
          navigationKey={active}
          navigation={
            grouped && (
              <AppShellAside title="Library">
                <NavList aria-label="Library views" defaultValue="recent">
                  <NavItem value="recent" label="Recent documents" />
                  <NavItem value="shared" label="Shared with me" />
                </NavList>
              </AppShellAside>
            )
          }
        >
          <div className="workspace-study-column">
            <Title as="h1" size="heading-m">
              {active}
            </Title>
            <Text as="p" color="secondary">
              {active === 'Library'
                ? 'Browse documents from your team.'
                : active === 'Home'
                  ? 'Pick up where you left off.'
                  : 'Manage your workspace preferences.'}
            </Text>
          </div>
        </AppShellStage>
      </AppShell>
    </OverlayExampleFrame>
  );
}
