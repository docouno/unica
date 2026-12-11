import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellLeftRail,
  AppShellStage,
  Avatar,
  Icon,
  NavItem,
  NavList,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Text,
} from '@docouno/unica';
import type { AppShellPanel } from '@docouno/unica';
import { BookOpenIcon, GearIcon } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { RailLeadingItem } from '../../prototypes/app-shell-rail-leading/app-shell-rail-leading.proto.js';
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
                    <RailLeadingItem
                      mode={mode}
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
                    side={mode === 'rail' ? 'end' : 'bottom'}
                    align="start"
                    aria-label="Account details"
                  >
                    <PopoverBody>
                      <Text size="body-s" weight="semibold">
                        Release engineer
                      </Text>
                      <Text size="caption-l" color="secondary">
                        Workspace member
                      </Text>
                    </PopoverBody>
                  </PopoverContent>
                </Popover>
              )}
            >
              {(mode) => (
                <>
                  <RailLeadingItem
                    mode={mode}
                    label="Library"
                    active
                    badge={2}
                    shortcut="Alt+L"
                    href="?item=03-document-collection"
                    leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />}
                  />
                  <RailLeadingItem
                    mode={mode}
                    label="Admin"
                    disabled
                    href="?item=10-workspace-admin"
                    leading={<Icon icon={GearIcon} usage="slot" size="m" />}
                  />
                </>
              )}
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
