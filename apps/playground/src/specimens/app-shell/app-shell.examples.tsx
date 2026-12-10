import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent, ReactElement, ReactNode } from 'react';
import {
  BellIcon,
  BookOpenIcon,
  CheckIcon,
  GearIcon,
  LockSimpleIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShieldCheckIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react/ssr';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  AppShellTopRail,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Grid,
  GridItem,
  Icon,
  IconButton,
  Input,
  NavItem,
  NavList,
  PropertyRow,
  SettingsRow,
  Stack,
  StickyActionBar,
  Text,
  Title,
  TreeItem,
  TreeView,
} from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { ResearchSearch } from './research-workspace.js';
import { useResearchNavigation } from './use-research-navigation.js';
import './app-shell.examples.css';

type Subject = PreviewProps['ctx']['subject'];

function Example({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className="shell-study-example">
      <Title as="h3" size="heading-s">
        {title}
      </Title>
      {children}
    </section>
  );
}

function ExampleNavigation({
  onActivate,
  subject,
}: {
  readonly subject?: Subject;
  readonly onActivate?: ((name: string) => void) | undefined;
}): ReactElement {
  return (
    <AppShellAside
      {...subject}
      className="shell-study-aside"
      title="Studio workspace"
      leading={<Avatar alt="" fallback="ST" size="xs" />}
      footer={
        <Text size="caption-l" color="muted">
          Shared with 8 people
        </Text>
      }
    >
      <TreeView
        label="Documents"
        defaultValue="Interview synthesis"
        defaultExpandedValues={['Research', 'Interviews']}
        onActivate={onActivate}
      >
        <TreeItem value="Research" label="Research" count={5}>
          <TreeItem value="Field notes" label="Field notes" />
          <TreeItem value="Interviews" label="Interviews" count={3}>
            <TreeItem value="Interview synthesis" label="Interview synthesis" />
            <TreeItem
              value="Interview transcripts and participant consent for the upcoming workshop"
              label="Interview transcripts and participant consent for the upcoming workshop"
            />
            <TreeItem
              value="Restricted recordings"
              label="Restricted recordings"
              disabled
              icon={LockSimpleIcon}
            />
          </TreeItem>
          <TreeItem value="Recruiting" label="Recruiting" />
        </TreeItem>
        <TreeItem value="Planning" label="Planning" count={12}>
          <TreeItem value="Timeline" label="Timeline" />
          <TreeItem value="Project briefs" label="Project briefs" />
        </TreeItem>
        <TreeItem value="Archive" label="Archive" count={124} />
        <TreeItem value="Templates" label="Templates" count={0} branch />
      </TreeView>
    </AppShellAside>
  );
}

export function NavigationStates({ ctx: { subject } }: PreviewProps): ReactElement {
  const workspace = useResearchNavigation({ brand: true, railProps: subject });
  const [current, setCurrent] = useState('notifications');
  const [drafts, setDrafts] = useState(0);
  return (
    <div className="shell-study-panels">
      <Example title="Workspace rail">
        <div className="shell-study-rail">{workspace.rail}</div>
      </Example>
      <Example title="NavList · routes and disclosure groups">
        <AppShellAside {...subject} className="shell-study-aside" title="Settings">
          <NavList label="Workspace" value={current} onValueChange={setCurrent}>
            <NavItem value="overview" label="Overview" icon={BookOpenIcon} />
            <NavItem value="inbox" label="Inbox" icon={BellIcon} count={12} />
            <NavItem value="preferences" label="Preferences" icon={GearIcon}>
              <NavItem value="profile" label="Profile" />
              <NavItem value="notifications" label="Notifications and delivery preferences" />
            </NavItem>
          </NavList>
          <NavList label="Administration" value={current} onValueChange={setCurrent}>
            <NavItem value="members" label="Members" icon={ShieldCheckIcon} count={0} />
            <NavItem value="audit" label="Audit log" icon={LockSimpleIcon} disabled />
          </NavList>
        </AppShellAside>
      </Example>
      <Example title="TreeView · branches and leaves">
        <ExampleNavigation subject={subject} />
      </Example>
      <Example title="Empty tree">
        <AppShellAside {...subject} className="shell-study-aside" title="New workspace">
          <TreeView
            label="Documents"
            actions={
              <IconButton
                aria-label="Create a document"
                icon={PlusIcon}
                size="s"
                variant="ghost"
                tone="neutral"
                onClick={() => setDrafts((n) => n + 1)}
              />
            }
          >
            {Array.from({ length: drafts }, (_, i) => (
              <TreeItem key={i} value={`draft-${i + 1}`} label={`Untitled ${i + 1}`} />
            ))}
          </TreeView>
        </AppShellAside>
      </Example>
    </div>
  );
}

export function ResearchCanvas({
  title = 'Interview synthesis',
}: {
  readonly title?: string;
}): ReactElement {
  return (
    <article className="shell-study-canvas">
      <Text size="caption-l" color="muted">
        Research library
      </Text>
      <Title size="heading-m">{title}</Title>
      <Text size="body-s" color="secondary">
        <bdi>Notes and decisions from the first round of fieldwork.</bdi>
      </Text>
      <Card size="s">
        <Text size="body-s" weight="semibold">
          Key finding
        </Text>
        <Text size="caption-l" color="muted">
          <bdi>
            People return to the workspace to see what changed and pick up where they left off.
          </bdi>
        </Text>
      </Card>
    </article>
  );
}

function InspectorRows({
  children,
  subject,
}: {
  readonly children?: ReactNode;
  readonly subject?: Subject;
}): ReactElement {
  const keyId = useId();
  return (
    <div className="shell-study-inspector">
      <PropertyRow {...subject} label="Owner">
        <Text size="caption-l">Research team</Text>
      </PropertyRow>
      <PropertyRow
        {...subject}
        label="Visibility"
        status={
          <Badge size="s" status="neutral">
            Read only
          </Badge>
        }
      >
        <Text size="caption-l" color="muted">
          Workspace
        </Text>
      </PropertyRow>
      <PropertyRow {...subject} label="Reference" controlId={keyId}>
        <Input
          id={keyId}
          dir="ltr"
          size="s"
          variant="ghost"
          defaultValue="RS-104"
          placeholder="Enter a reference"
        />
      </PropertyRow>
      {children}
    </div>
  );
}

function LiveWorkspace({
  subject,
  initialPanel,
}: {
  readonly subject: Subject;
  readonly initialPanel?: 'navigation' | 'inspector';
}): ReactElement {
  const workspace = useResearchNavigation();
  const [panel, setPanel] = useState<'navigation' | 'inspector' | null>(initialPanel ?? null);
  const canvas = useRef<HTMLElement>(null);

  return (
    <AppShell
      {...subject}
      scrollMode="contained"
      style={{ blockSize: '100%' }}
      topRail={
        <AppShellTopRail brand={<Avatar alt="Studio workspace" fallback="ST" size="s" />}>
          <ResearchSearch />
        </AppShellTopRail>
      }
      leftRail={workspace.rail}
    >
      <AppShellStage
        canvasAs="section"
        canvasLabel="Research workspace"
        canvasRef={canvas}
        navigationKey={workspace.revision}
        navigationResizable
        inspectorResizable
        compactPanel={panel}
        onCompactPanelChange={setPanel}
        navigation={<ExampleNavigation onActivate={workspace.openDocument} />}
        inspector={
          <AppShellAside
            title="Document properties"
            footer={
              <Text size="caption-l" color="muted">
                Updated today
              </Text>
            }
          >
            <InspectorRows>
              {[
                ['Phase', 'Discovery'],
                ['Review', 'In progress'],
                ['Participants', '12 interviews'],
                ['Collection', 'Field research'],
                ['Created', 'September 8'],
                ['Last edited by', 'Research team'],
                ['Version', '4'],
              ].map(([label, value]) => (
                <PropertyRow key={label} label={label}>
                  <Text size="caption-l">{value}</Text>
                </PropertyRow>
              ))}
            </InspectorRows>
          </AppShellAside>
        }
        header={
          <AppShellHeader
            actions={
              <Button
                size="s"
                variant="secondary"
                tone="neutral"
                iconLeft={PlusIcon}
                onClick={() => {
                  workspace.openDocument('Untitled note');
                  canvas.current?.focus({ preventScroll: true });
                }}
              >
                New note
              </Button>
            }
          >
            Studio / Research
          </AppShellHeader>
        }
      >
        <ResearchCanvas title={workspace.title} />
        <div className="shell-study-canvas">
          <Title as="h2" size="heading-s">
            Next sessions
          </Title>
          {[
            'Invite reviewers',
            'Share the shortlist',
            'Update the research guide',
            'Publish the findings',
          ].map((title) => (
            <Card size="s" key={title}>
              <Text size="body-s">{title}</Text>
            </Card>
          ))}
        </div>
      </AppShellStage>
    </AppShell>
  );
}

export function ResponsiveShell({ ctx }: PreviewProps): ReactElement {
  return (
    <OverlayExampleFrame ctx={ctx} title="Responsive workspace" height={580} modal>
      <LiveWorkspace subject={ctx.subject} />
    </OverlayExampleFrame>
  );
}

export function DrawerLayouts({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="shell-study-panels">
      {(['navigation', 'inspector'] as const).map((side) => (
        <div key={side} className="shell-study-mobile">
          <OverlayExampleFrame
            ctx={ctx}
            title={side === 'navigation' ? 'Compact navigation' : 'Compact inspector'}
            height={380}
            modal
          >
            <LiveWorkspace initialPanel={side} subject={ctx.subject} />
          </OverlayExampleFrame>
        </div>
      ))}
    </div>
  );
}

export function Properties({ ctx: { subject } }: PreviewProps): ReactElement {
  const id = useId();
  const [alias, setAlias] = useState('Design team!');
  const invalidAlias = !/^(?:\p{L}\p{M}*|\p{Nd}|-)*$/u.test(alias);
  return (
    <div className="shell-study-panels shell-study-property-samples">
      <Example title="SettingsRow · standard settings">
        <Card className="shell-study-properties" size="s">
          <SettingsRow
            {...subject}
            label="Default view"
            description={<bdi>Applies when opening a project on this device.</bdi>}
            controlId={`${id}-view`}
            descriptionId={`${id}-view-hint`}
          >
            <Input
              id={`${id}-view`}
              aria-describedby={`${id}-view-hint`}
              dir="auto"
              size="s"
              defaultValue="Library"
            />
          </SettingsRow>
          <SettingsRow
            {...subject}
            label="Permission inheritance"
            description={<bdi>Managed by your workspace administrator.</bdi>}
            status={
              <Badge size="s" status="neutral">
                Managed
              </Badge>
            }
            controlId={`${id}-managed`}
            descriptionId={`${id}-managed-hint`}
          >
            <Input
              id={`${id}-managed`}
              aria-describedby={`${id}-managed-hint`}
              dir="auto"
              size="s"
              defaultValue="Workspace"
              disabled
            />
          </SettingsRow>
          <SettingsRow
            {...subject}
            label="Workspace alias"
            description={
              <Text
                as="span"
                id={`${id}-alias-hint`}
                size="caption-l"
                color={invalidAlias ? 'danger' : 'secondary'}
              >
                <bdi>An alias can contain letters, digits and hyphens.</bdi>
              </Text>
            }
            status={
              invalidAlias && (
                <Badge size="s" status="danger">
                  Invalid
                </Badge>
              )
            }
            controlId={`${id}-alias`}
          >
            <Input
              id={`${id}-alias`}
              dir="auto"
              aria-describedby={`${id}-alias-hint`}
              size="s"
              status={invalidAlias ? 'danger' : 'neutral'}
              value={alias}
              onChange={(event) => setAlias(event.currentTarget.value)}
            />
          </SettingsRow>
        </Card>
      </Example>
      <Example title="PropertyRow · narrow inspector">
        <AppShellAside className="shell-study-property-aside" title="Document properties">
          <InspectorRows subject={subject} />
        </AppShellAside>
      </Example>
    </div>
  );
}

type SaveState = 'clean' | 'dirty' | 'saving' | 'error';

function SaveBar({
  state,
  subject,
  onDiscard,
  form,
}: {
  readonly subject: Subject;
  readonly state: SaveState;
  readonly onDiscard?: () => void;
  readonly form?: string;
}): ReactElement {
  const saving = state === 'saving';
  const clean = state === 'clean';
  return (
    <StickyActionBar
      {...subject}
      state={state}
      className="shell-study-bar"
      aria-label="Document changes"
      actions={
        <>
          <Button
            size="s"
            variant="ghost"
            tone="neutral"
            disabled={clean || saving}
            onClick={onDiscard}
          >
            Discard
          </Button>
          <Button
            size="s"
            disabled={clean}
            loading={saving}
            type={form ? 'submit' : 'button'}
            form={form}
          >
            {state === 'error' ? 'Retry save' : 'Save changes'}
          </Button>
        </>
      }
    >
      <div className="shell-study-sticky-message" role="status">
        <Icon
          usage="slot"
          icon={clean ? CheckIcon : state === 'error' ? WarningCircleIcon : PencilSimpleIcon}
        />
        <bdi>
          {
            {
              clean: 'All changes saved',
              dirty: 'Unsaved changes',
              saving: 'Saving changes…',
              error: 'Could not save. Your changes are still here.',
            }[state]
          }
        </bdi>
      </div>
    </StickyActionBar>
  );
}

export function SaveStates({ ctx }: PreviewProps): ReactElement {
  const [state, setState] = useState<SaveState>('dirty');
  const fail = ctx.story?.controls.fail === true;
  const pendingSave = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pendingSave.current), []);
  const [saved, setSaved] = useState('Research workspace');
  const [draft, setDraft] = useState('Field research workspace');
  const field = useRef<HTMLInputElement>(null);

  const formId = useId();

  function save(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (pendingSave.current !== undefined || state === 'clean') {
      return;
    }
    if (fail) {
      ctx.story?.setControl('fail', false);
    }
    const doc = event.currentTarget.ownerDocument;
    const trigger = (event.nativeEvent as SubmitEvent).submitter;
    setState('saving');
    pendingSave.current = window.setTimeout(() => {
      pendingSave.current = undefined;
      if (fail) {
        setState('error');
        return;
      }
      const restoreFocus = trigger && doc.activeElement === trigger;
      setSaved(draft);
      setState('clean');
      if (restoreFocus) {
        window.requestAnimationFrame(() => {
          if (doc.activeElement === doc.body || doc.activeElement === trigger) {
            field.current?.focus();
          }
        });
      }
    }, 700);
  }

  return (
    <AppShell scrollMode="contained" style={{ blockSize: 360 }}>
      <AppShellStage
        canvasAs="section"
        canvasLabel="Workspace settings"
        header={<AppShellHeader>Workspace settings</AppShellHeader>}
      >
        <form id={formId} onSubmit={save} className="shell-study-canvas">
          <Title size="heading-m">Preferences</Title>
          <label>
            Workspace name
            <Input
              ref={field}
              dir="auto"
              size="m"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setState(event.target.value === saved ? 'clean' : 'dirty');
              }}
              name="workspaceName"
              readOnly={state === 'saving'}
            />
          </label>
          <Card size="s">
            <Text size="body-s" weight="semibold">
              Access and permissions
            </Text>
            <Text size="body-s" color="secondary">
              <bdi>Only invited members can open this workspace.</bdi>
            </Text>
          </Card>
          <Card size="s">
            <Text size="body-s" weight="semibold">
              Review reminders
            </Text>
            <Text size="body-s" color="secondary">
              <bdi>Editors receive a weekly digest of documents awaiting review.</bdi>
            </Text>
          </Card>
        </form>
        <SaveBar
          subject={ctx.subject}
          state={state}
          form={formId}
          onDiscard={() => {
            setDraft(saved);
            setState('clean');
            field.current?.focus();
          }}
        />
      </AppShellStage>
    </AppShell>
  );
}

export function SaveStateGallery({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="shell-study-save-previews" inert>
      {(['clean', 'dirty', 'saving', 'error'] as const).map((state) => (
        <SaveBar key={state} state={state} subject={ctx.subject} />
      ))}
    </div>
  );
}

const layoutMedia = ['(width >= 768px)', '(width >= 1024px)', '(width >= 1440px)'];

function observeLayoutWidth(onChange: () => void): () => void {
  const queries = layoutMedia.map((query) => window.matchMedia(query));
  for (const query of queries) {
    query.addEventListener('change', onChange);
  }
  return () => {
    for (const query of queries) {
      query.removeEventListener('change', onChange);
    }
  };
}

function layoutWidthStep(): number {
  return layoutMedia.filter((query) => window.matchMedia(query).matches).length;
}

export function LayoutExamples({ ctx }: PreviewProps): ReactElement {
  // Refresh the pinned study when Chromium retains old media styles inside the inspection panes.
  const step = useSyncExternalStore(observeLayoutWidth, layoutWidthStep, () => 0);
  return (
    <div
      className={`shell-study-stack shell-study-layout${ctx.surface === 'overlay' ? ' unica-overlay-surface' : ''}`}
      key={step}
    >
      <Example title="Box, Stack and Flex · spacing, baseline and wrapping">
        <Box
          {...ctx.subject}
          className="shell-study-layout-guide shell-study-layout-box"
          padding={{ tablet: 24, desktop: 32 }}
        >
          <Stack gap={{ mobile: 8, tablet: 16 }}>
            <div className="shell-study-layout-cell">Workspace access</div>
            <Flex
              wrap="wrap"
              align="center"
              gap={{ mobile: 8, tablet: 16 }}
              direction={{ mobile: 'column', tablet: 'row' }}
            >
              <div className="shell-study-layout-cell">Editors</div>
              <div className="shell-study-layout-cell">External collaborators</div>
              <div className="shell-study-layout-cell">Service accounts</div>
            </Flex>
            <Flex wrap="wrap" align="baseline" gap={8}>
              <Title as="h4" size="heading-s">
                Permissions
              </Title>
              <Text size="caption-l" color="muted">
                Updated today
              </Text>
            </Flex>
          </Stack>
        </Box>
      </Example>
      <Example title="Grid and GridItem · one to four tracks">
        <Grid
          {...ctx.subject}
          className="shell-study-layout-guide"
          columns={{ mobile: 1, tablet: 2, desktop: 3, wide: 4 }}
          gap={{ mobile: 8, tablet: 16, wide: 24 }}
        >
          <GridItem span={{ mobile: 1, desktop: 2 }} className="shell-study-layout-cell">
            All teams
          </GridItem>
          <GridItem className="shell-study-layout-cell">HR</GridItem>
          <GridItem className="shell-study-layout-cell">IT</GridItem>
          <GridItem className="shell-study-layout-cell" hidden>
            Hidden item
          </GridItem>
          <GridItem className="shell-study-layout-cell">QA</GridItem>
        </Grid>
      </Example>
      <Example title="Container · 720, 960 and 1280px">
        <Stack gap={8}>
          {(['s', 'm', 'l'] as const).map((size, index) => (
            <Container
              {...ctx.subject}
              size={size}
              className="shell-study-layout-guide shell-study-layout-measure"
              key={size}
            >
              <div className="shell-study-layout-cell">{[720, 960, 1280][index]}px</div>
            </Container>
          ))}
        </Stack>
      </Example>
    </div>
  );
}
