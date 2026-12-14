import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellRailItem,
  AppShellStage,
  Avatar,
  Icon,
  NavItem,
  NavList,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  Text,
} from '@docouno/unica';
import type { AppShellPanel } from '@docouno/unica';
import { BookOpenIcon, GearIcon } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewContext } from '../../workbench/types.js';

export function RailLeadingStudy({
  ctx,
  sheet = false,
}: {
  readonly ctx: PreviewContext;
  readonly sheet?: boolean;
}) {
  const [panel, setPanel] = useState<AppShellPanel | null>(sheet ? 'navigation' : null);
  const portrait = ctx.story?.controls.portrait === true;
  return (
    <div style={sheet ? { inlineSize: 390, maxInlineSize: '100%' } : undefined}>
      <OverlayExampleFrame
        ctx={ctx}
        title="Account navigation preview"
        height={460}
        scopePortals
        linksToParent
      >
        <AppShell
          scrollMode="contained"
          style={{ blockSize: 460 }}
          leftRail={
            <AppShellLeftRail
              aria-label="Workspace sections"
              footer={(mode) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <AppShellRailItem
                      label="Account"
                      leading={
                        <Avatar
                          size="xs"
                          alt=""
                          name="Release engineer"
                          src={portrait ? '/assets/avatar-person-light.png' : undefined}
                        />
                      }
                    />
                  </PopoverTrigger>
                  <PopoverContent
                    size="s"
                    width="s"
                    side={mode === 'rail' ? 'end' : 'bottom'}
                    align="start"
                    aria-label="Account details"
                  >
                    <PopoverHeader>
                      <Text size="body-s" weight="semibold">
                        Release engineer
                      </Text>
                      <Text size="caption-l" color="secondary">
                        Workspace member
                      </Text>
                      <PopoverClose />
                    </PopoverHeader>
                  </PopoverContent>
                </Popover>
              )}
            >
              <AppShellRailItem
                asChild
                label="Library"
                active
                badge={2}
                shortcut="Alt+L"
                leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />}
              >
                <a href="?item=03-document-collection" />
              </AppShellRailItem>
              <AppShellRailItem
                asChild
                label="Admin"
                disabled
                leading={<Icon icon={GearIcon} usage="slot" size="m" />}
              >
                <a href="?item=10-workspace-admin" />
              </AppShellRailItem>
            </AppShellLeftRail>
          }
        >
          <AppShellStage
            canvasAs="section"
            canvasLabel="Library preview"
            header={<AppShellHeader>Library</AppShellHeader>}
            navigation={
              !sheet && (
                <AppShellAside title="Collections">
                  <NavList label="Documents">
                    <NavItem value="runbooks" label="Runbooks" />
                  </NavList>
                </AppShellAside>
              )
            }
            compactPanel={panel}
            onCompactPanelChange={setPanel}
          >
            <div style={{ padding: 16 }}>
              <Text>Engineering runbooks</Text>
            </div>
          </AppShellStage>
        </AppShell>
      </OverlayExampleFrame>
    </div>
  );
}
