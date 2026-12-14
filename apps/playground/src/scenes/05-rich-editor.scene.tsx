import {
  AppShellSubbar,
  Badge,
  Blockquote,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
  Button,
  Checkbox,
  Code,
  Divider,
  FormField,
  Icon,
  IconButton,
  Input,
  Kbd,
  Link,
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Spinner,
  SuggestionMenu,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  Text,
  Title,
  ToastProvider,
  useSuggestionNavigation,
  useToast,
} from '@docouno/unica';
import { useId, useState } from 'react';
import { folioSceneHref } from './folio/folio.routes.js';
import type { ReactElement } from 'react';
import {
  ArrowUpRightIcon,
  CodeIcon,
  LinkIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
  WarningIcon,
} from '@phosphor-icons/react';
import { FolioToastRegion } from './folio/folio.toast.js';
import { FolioScene, FolioWorkspace, Person, TeamMembers } from './folio/folio.shared.js';
import { defineFolioWorkspaceScene } from './folio/folio.workbench.js';

const blocks = [
  {
    value: 'warning',
    label: 'Warning callout',
    description: 'Pre-flight safety gate or quorum check',
    icon: WarningIcon,
  },
  {
    value: 'code',
    label: 'Fenced command block',
    description: 'Executable shell or SQL verification snippet',
    icon: CodeIcon,
  },
  {
    value: 'runbook',
    label: 'Runbook embed',
    description: 'Live status card linked to a Tier-0 playbook',
    icon: LinkIcon,
  },
] as const;

function EditorScene(): ReactElement {
  const toast = useToast();
  const showNotice = (title: string): void => {
    toast.show({ title, status: 'success' });
  };
  const referenceFormId = useId();
  const [mode, setMode] = useState('write');
  const [preview, setPreview] = useState(false);
  const editing = mode === 'write' && !preview;
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [reference, setReference] = useState<string | null>('/runbooks/zero-downtime-pg-failover');
  const [pinned, setPinned] = useState(true);
  const [editor, setEditor] = useState<HTMLInputElement | null>(null);
  const [slashOpen, setSlashOpen] = useState(false);
  const [query, setQuery] = useState('/');
  const [insertedBlock, setInsertedBlock] = useState('');
  const navigation = useSuggestionNavigation({
    open: editing && slashOpen && query.startsWith('/'),
    options: blocks
      .filter((block) =>
        (block.value + ' ' + block.label + ' ' + block.description)
          .toLowerCase()
          .includes(query.slice(1).toLowerCase()),
      )
      .map(({ value, ...item }) => ({ ...item, key: value })),
    onChoose: (key) => {
      setInsertedBlock(blocks.find((block) => block.value === key)?.label ?? '');
      setSlashOpen(false);
      setQuery('');
    },
    onDismiss: () => setSlashOpen(false),
  });
  const referenceLabel = reference ? 'Edit document reference' : 'Add document reference';
  const workspace = (
    <FolioWorkspace
      breadcrumb={
        <Breadcrumb size="s" overflow="collapse">
          <BreadcrumbLink href={folioSceneHref('02-workspace-overview')}>
            Platform Eng
          </BreadcrumbLink>
          <span>Architecture</span>
          <BreadcrumbPage>ADR-014 Traffic Draining</BreadcrumbPage>
        </Breadcrumb>
      }
      documentTabs
      minHeight={1040}
      actions={
        <div className="folio-row folio-wrap">
          <span className="folio-row">
            <Spinner size="s" tone="muted" />
            <Text size="caption-l" color="muted">
              Saving draft…
            </Text>
          </span>
          <TeamMembers compact />
          <Button
            size="s"
            variant="secondary"
            tone="neutral"
            onClick={() => {
              setReferenceOpen(false);
              setPreview(mode === 'write' ? !preview : true);
              setMode('write');
            }}
          >
            {mode === 'write' && preview ? 'Exit preview' : 'Preview'}
          </Button>
          <Button
            size="s"
            onClick={() => showNotice('Revision prepared for your workspace’s publishing review.')}
          >
            Publish changes
          </Button>
        </div>
      }
      subbar={
        <AppShellSubbar
          actions={
            editing && (
              <div className="folio-row">
                <Text size="caption-l" color="muted">
                  Insert block
                </Text>
                <Kbd>⌘/</Kbd>
              </div>
            )
          }
        >
          <TabsList aria-label="Editor views" className="folio-editor-mode-tabs">
            <TabsTrigger value="write">Write</TabsTrigger>
            <TabsTrigger value="diff" count={42} countLabel="42 changed lines">
              Diff
            </TabsTrigger>
            <TabsTrigger value="split">Split</TabsTrigger>
          </TabsList>
          {editing && (
            <>
              <Divider orientation="vertical" className="folio-editor-tool-divider" />
              <div className="folio-row">
                <IconButton
                  size="s"
                  variant="ghost"
                  icon={TextBIcon}
                  aria-label="Bold"
                  pressed={bold}
                  onPressedChange={setBold}
                />
                <IconButton
                  size="s"
                  variant="ghost"
                  icon={TextItalicIcon}
                  aria-label="Italic"
                  pressed={italic}
                  onPressedChange={setItalic}
                />
                <IconButton
                  size="s"
                  variant="ghost"
                  icon={TextUnderlineIcon}
                  aria-label="Underline"
                  pressed={underline}
                  onPressedChange={setUnderline}
                />
                <PopoverTrigger asChild>
                  <IconButton
                    size="s"
                    variant="ghost"
                    icon={LinkIcon}
                    aria-label={referenceLabel}
                  />
                </PopoverTrigger>
                <IconButton
                  size="s"
                  variant="ghost"
                  icon={ListBulletsIcon}
                  aria-label="Insert block"
                  onClick={() => {
                    setQuery('/');
                    editor?.focus();
                    setSlashOpen(true);
                  }}
                />
              </div>
            </>
          )}
        </AppShellSubbar>
      }
    >
      <div className="folio-prose-stage folio-editor-stage">
        <article className="folio-prose">
          <div className="folio-row folio-between folio-wrap">
            <div className="folio-row folio-wrap">
              <Badge status="accent" size="s" dot>
                Draft · v3.3
              </Badge>
              <Text size="caption-l" color="muted">
                Architecture Decision Record · Target: Q4 Edge Rollout
              </Text>
            </div>
            <Person initials="NW" name="Core networking · Editing" />
          </div>
          <div className="folio-stack">
            <Title as="h1" size="heading-xl">
              ADR-014: Regional Envoy Traffic Draining
            </Title>
            <Text size="body-m" color="secondary">
              Defines deterministic connection-draining budgets and healthcheck shedding when
              evacuating an availability zone under elevated p99 latency.
            </Text>
          </div>
          <Divider decorative={false} />
          <TabsPanel value="diff" className="folio-stack">
            <Title as="h2" size="body-m">
              Draft comparison
            </Title>
            <Text size="body-s" color="secondary">
              <bdi>38 additions · 4 removals</bdi>
            </Text>
            <Text size="body-s">
              <del>
                <bdi>Drain healthchecks for 30 seconds.</bdi>
              </del>
            </Text>
            <Text size="body-s">
              <ins>
                <bdi>
                  Drain healthchecks for 45 seconds while sibling zones absorb pooled connections.
                </bdi>
              </ins>
            </Text>
          </TabsPanel>
          <TabsPanel value="split" className="folio-stack">
            <Title as="h2" size="body-m">
              Compare revisions
            </Title>
            <div className="folio-editor-revisions">
              <section className="folio-stack">
                <Title as="h3" size="body-m">
                  Verified revision
                </Title>
                <Text size="body-s">
                  <bdi>Drain healthchecks for 30 seconds.</bdi>
                </Text>
              </section>
              <section className="folio-stack">
                <Title as="h3" size="body-m">
                  Current draft
                </Title>
                <Text size="body-s">
                  <bdi>
                    Drain healthchecks for 45 seconds while sibling zones absorb pooled connections.
                  </bdi>
                </Text>
              </section>
            </div>
          </TabsPanel>
          <TabsPanel value="write" className="folio-stack">
            <section className="folio-stack">
              <Title as="h2" size="body-m">
                1. Context & cross-region failover contract
              </Title>
              <Blockquote size="s" attribution="Core Networking Charter · §2.4">
                Never shed regional ingress faster than downstream connection pools can re-establish
                TLS sessions in sibling zones.
              </Blockquote>
              <Text size="body-s">
                Regional drain budgets signal <Code>x-envoy-drain: 1</Code> and inherit quorum from{' '}
                {reference && !preview ? (
                  <PopoverTrigger asChild>
                    <Link href={reference}>
                      Zero-Downtime PG Failover{' '}
                      <Icon usage="slot" icon={ArrowUpRightIcon} size="inherit" />
                    </Link>
                  </PopoverTrigger>
                ) : (
                  'Zero-Downtime PG Failover'
                )}
              </Text>
              <Text
                size="body-s"
                style={{
                  fontWeight: bold ? 700 : undefined,
                  fontStyle: italic ? 'italic' : undefined,
                  textDecoration: underline ? 'underline' : undefined,
                }}
              >
                Drain healthchecks hold Envoy listeners in graceful shed mode for 45 seconds while
                sibling availability zones absorb pooled TLS connections.
              </Text>
            </section>
            {!preview && (
              <section className="folio-stack">
                <Title as="h2" size="body-m">
                  2. Rollout slash-command
                </Title>
                <Text size="body-s" color="secondary">
                  Type / to insert a live callout, SQL verification check, or runbook embed:
                </Text>
                <div className="folio-slash-command">
                  <Input
                    size="s"
                    aria-label="Insert an editorial block"
                    ref={setEditor}
                    {...navigation.editorProps}
                    onKeyDown={(event) => {
                      if (navigation.handleKey(event.nativeEvent)) {
                        event.preventDefault();
                        event.stopPropagation();
                      }
                    }}
                    iconLeft={MagnifyingGlassIcon}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.currentTarget.value);
                      setSlashOpen(true);
                    }}
                    onFocus={() => setSlashOpen(true)}
                  />
                  <SuggestionMenu
                    {...navigation.menuProps}
                    anchor={{ editor, getAnchor: () => editor?.getBoundingClientRect() ?? null }}
                    label="Editorial blocks"
                    emptyMessage="No matching blocks"
                  />
                </div>
                {insertedBlock && (
                  <div className="folio-notice" role="status">
                    {insertedBlock} inserted in the draft.
                  </div>
                )}
              </section>
            )}
          </TabsPanel>
        </article>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>{referenceLabel}</PopoverTitle>
            <PopoverDescription>
              Keep the supporting runbook close to the decision.
            </PopoverDescription>
            <PopoverClose aria-label="Close reference editor" />
          </PopoverHeader>
          <PopoverBody>
            <form
              id={referenceFormId}
              className="folio-stack"
              onSubmit={(event) => {
                event.preventDefault();
                const values = new FormData(event.currentTarget);
                const path = values.get('reference');
                if (typeof path !== 'string') {
                  return;
                }
                setReference(path.trim());
                setPinned(values.has('pinned'));
                setReferenceOpen(false);
                showNotice('Document reference updated.');
              }}
            >
              <FormField
                controlId={`${referenceFormId}-path`}
                label="Document path"
                size="s"
                required
              >
                <Input
                  id={`${referenceFormId}-path`}
                  size="s"
                  name="reference"
                  defaultValue={reference ?? ''}
                  required
                  pattern={'.*\\S.*'}
                  dir="ltr"
                  placeholder="/runbooks/document-name"
                />
              </FormField>
              <Checkbox
                size="s"
                name="pinned"
                defaultChecked={pinned}
                label="Pin to verified revision (v14)"
              />
            </form>
          </PopoverBody>
          <PopoverFooter className="folio-editor-reference-actions">
            <Button
              size="s"
              variant="ghost"
              tone="danger"
              disabled={!reference}
              onClick={() => {
                setReference(null);
                setReferenceOpen(false);
                showNotice('Document reference unlinked.');
              }}
            >
              Unlink
            </Button>
            <div className="folio-row folio-wrap">
              <Button
                size="s"
                variant="secondary"
                tone="neutral"
                onClick={() => setReferenceOpen(false)}
              >
                Cancel
              </Button>
              <Button size="s" type="submit" form={referenceFormId}>
                Apply
              </Button>
            </div>
          </PopoverFooter>
        </PopoverContent>
      </div>
    </FolioWorkspace>
  );
  return (
    <FolioScene>
      <Popover open={referenceOpen} onOpenChange={setReferenceOpen}>
        <Tabs
          size="s"
          value={mode}
          onValueChange={(value) => {
            if (value !== 'write') {
              setReferenceOpen(false);
            }
            setMode(value);
          }}
        >
          {workspace}
        </Tabs>
      </Popover>
      <FolioToastRegion />
    </FolioScene>
  );
}

export default defineFolioWorkspaceScene({
  id: '05-rich-editor',
  title: '05 · Rich Editor & Slash Autocomplete',
  group: 'Folio',
  defaultViewport: 1440,
  uses: [
    'app-shell',
    'workspace-rail',
    'tree-view',
    'document-tabs',
    'avatar',
    'avatar-group',
    'badge',
    'blockquote',
    'breadcrumb',
    'button',
    'checkbox',
    'code',
    'divider',
    'form-field',
    'icon',
    'indicator',
    'input',
    'kbd',
    'link',
    'suggestion-menu',
    'popover',
    'spinner',
    'tabs',
    'text',
    'title',
    'toast',
    'tooltip',
  ],
  render: () => (
    <ToastProvider>
      <EditorScene />
    </ToastProvider>
  ),
});
