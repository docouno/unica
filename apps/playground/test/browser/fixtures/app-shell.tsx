import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
  Button,
  Card,
  DocumentTabs,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  ToastProvider,
  ToastViewport,
  useToast,
} from '@docouno/unica';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { FolioRail } from '../../../src/scenes/folio/folio.navigation.js';

const documents = [
  'Platform architecture',
  'Research interviews',
  'Interview synthesis',
  'Workshop notes',
  'Planning checklist',
  'Field observations',
].map((label, index) => ({ value: String(index), label }));

function InspectorContent(): ReactElement {
  const toast = useToast();
  const [edits, setEdits] = useState(0);
  return (
    <>
      <HoverCard>
        <HoverCardTrigger href="#team">Owner team</HoverCardTrigger>
        <HoverCardContent>Maintains the reference documentation.</HoverCardContent>
      </HoverCard>
      <label>
        Reference <input defaultValue="RS-104" name="reference" />
      </label>
      <button type="button" onClick={() => setEdits(edits + 1)}>
        Edits {edits}
      </button>
      <Modal>
        <ModalTrigger>Confirm publication</ModalTrigger>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>Confirmation</ModalTitle>
            <ModalClose />
          </ModalHeader>
          <ModalBody>
            <label>
              Justification <input />
            </label>
            <button
              type="button"
              onClick={() => toast.show({ title: 'Review received', persistent: true })}
            >
              Acknowledge
            </button>
          </ModalBody>
        </ModalContent>
      </Modal>
      <div style={{ minBlockSize: 600 }} />
    </>
  );
}

function Workspace(): ReactElement {
  const [items, setItems] = useState(documents);
  const [current, setCurrent] = useState('0');
  const [revision, setRevision] = useState(0);
  const [publications, setPublications] = useState(0);
  const [navigation, setNavigation] = useState(true);
  const [inspector, setInspector] = useState(true);
  const [controlled, setControlled] = useState(false);
  const [requested, setRequested] = useState<('navigation' | 'inspector' | null)[]>([]);
  const [compact, setCompact] = useState<'inspector' | null>(null);
  const [presentations, setPresentations] = useState<string[]>([]);
  const [contained, setContained] = useState(true);
  return (
    <>
      <form aria-label="Workspace form" onSubmit={(event) => event.preventDefault()}>
        <AppShell
          data-testid="shell"
          scrollMode={contained ? 'contained' : 'document'}
          style={contained ? { height: 480 } : undefined}
          topRail={
            <AppShellTopRail
              brand="W"
              actions={
                <Button size="s" onClick={() => setPublications(publications + 1)}>
                  Publish
                </Button>
              }
            >
              <DocumentTabs
                items={items}
                value={current}
                onValueChange={setCurrent}
                onAdd={() => {
                  const value = String(items.length);
                  setItems([...items, { value, label: `Untitled ${value}` }]);
                  setCurrent(value);
                  return value;
                }}
              />
            </AppShellTopRail>
          }
          leftRail={
            <FolioRail
              active="documents"
              preferencesShortcutHint={{ label: 'Preferences & shortcuts', shortcut: '⌘,' }}
            />
          }
        >
          <AppShellStage
            key={controlled ? 'controlled' : 'local'}
            data-testid="stage"
            canvasAs="section"
            navigationKey={revision}
            compactPanel={controlled ? compact : undefined}
            onCompactPanelChange={(next) => setRequested((events) => [...events, next])}
            navigation={
              navigation ? (
                <AppShellAside
                  data-testid="navigation"
                  title="Workspace"
                  footer="Reference library"
                >
                  <button type="button" onClick={() => setRevision(revision + 1)}>
                    Open reference
                  </button>
                  <label>
                    Filter documents <input />
                  </label>
                </AppShellAside>
              ) : undefined
            }
            header={
              <AppShellHeader actions={<Button size="s">New note</Button>}>
                <div>
                  Platform engineering
                  <br />
                  Document collection
                </div>
              </AppShellHeader>
            }
            subbar={<AppShellSubbar>Collection filters</AppShellSubbar>}
            inspector={
              inspector ? (
                <AppShellAside
                  data-testid="inspector"
                  title="Document properties"
                  footer="Reference metadata"
                  onPresentationChange={(mode) => setPresentations((events) => [...events, mode])}
                >
                  <InspectorContent />
                </AppShellAside>
              ) : undefined
            }
          >
            <Card data-testid="card">Document canvas</Card>
            <div style={{ minBlockSize: 1000 }} />
          </AppShellStage>
        </AppShell>
      </form>
      <button type="button" onClick={() => setControlled(!controlled)}>
        Control panels
      </button>
      <button type="button" onClick={() => setCompact(compact ? null : 'inspector')}>
        Request Inspector
      </button>
      <button type="button" onClick={() => setNavigation(!navigation)}>
        Toggle navigation slot
      </button>
      <button type="button" onClick={() => setInspector(!inspector)}>
        Toggle inspector slot
      </button>
      <button type="button" onClick={() => setContained(!contained)}>
        Toggle scroll mode
      </button>
      <output data-testid="publications">{publications}</output>
      <output data-testid="requests">{JSON.stringify(requested)}</output>
      <output data-testid="modes">{presentations.join(',')}</output>
    </>
  );
}

export default function AppShellFixture(): ReactElement {
  return (
    <ToastProvider>
      <Workspace />
      <ToastViewport />
    </ToastProvider>
  );
}
