import {
  AppShell,
  AppShellHeader,
  AppShellStage,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
  Icon,
  IconButton,
  UnicaProvider,
} from '@docouno/unica';
import { GearIcon, HouseIcon, MagnifyingGlassIcon, StarIcon } from '@phosphor-icons/react';
import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';

function StatefulAncestor(): JSX.Element {
  const [item, setItem] = useState({ label: 'Runbooks', href: '#runbooks' });
  const attachments = useRef(0);
  const attach = useCallback((link: HTMLAnchorElement | null) => {
    if (link) {
      link.dataset.refAttachments = String(++attachments.current);
    }
  }, []);
  useEffect(() => {
    const change = (event: Event): void => setItem((event as CustomEvent<typeof item>).detail);
    document.addEventListener('change-ancestor-label', change);
    return () => document.removeEventListener('change-ancestor-label', change);
  }, []);
  return (
    <BreadcrumbLink href={item.href} id="compact-runbooks" ref={attach}>
      {item.label}
    </BreadcrumbLink>
  );
}

interface ReplaceableLocation {
  readonly label: string;
  readonly link: boolean;
}

function ReplaceableAncestor(): JSX.Element {
  const [location, setLocation] = useState<ReplaceableLocation>({
    label: 'Unconfirmed guide',
    link: true,
  });
  useEffect(() => {
    const change = (event: Event): void =>
      setLocation((event as CustomEvent<ReplaceableLocation>).detail);
    document.addEventListener('replace-ancestor-link', change);
    return () => document.removeEventListener('replace-ancestor-link', change);
  }, []);

  return location.link ? (
    <BreadcrumbLink asChild>
      <a href="#vetoed" onClick={(event) => event.preventDefault()}>
        {location.label}
      </a>
    </BreadcrumbLink>
  ) : (
    <span>{location.label}</span>
  );
}

export default function BreadcrumbCollapseFixture(): JSX.Element {
  const [location, setLocation] = useState('Backup guide');
  const [submits, setSubmits] = useState(0);
  const [hasCurrent, setHasCurrent] = useState(true);
  const [hasRoute, setHasRoute] = useState(true);
  useEffect(() => {
    const change = (event: Event): void => setHasCurrent((event as CustomEvent<boolean>).detail);
    const remove = (): void => setHasRoute(false);
    document.addEventListener('change-path-count', change);
    document.addEventListener('remove-path-ancestor', remove);
    return () => {
      document.removeEventListener('change-path-count', change);
      document.removeEventListener('remove-path-ancestor', remove);
    };
  }, []);
  return (
    <>
      <AppShell style={{ minBlockSize: 0 }}>
        <AppShellStage
          canvasAs="section"
          canvasLabel="Work area"
          header={
            <AppShellHeader
              data-testid="compact-header"
              actions={
                <>
                  <IconButton size="s" aria-label="Search" icon={MagnifyingGlassIcon} />
                  <IconButton size="s" aria-label="Favorite" icon={StarIcon} />
                  <IconButton size="s" aria-label="Settings" icon={GearIcon} />
                </>
              }
            >
              <UnicaProvider messages={{ breadcrumb: { ancestors: 'Разделы пути' } }}>
                <Breadcrumb
                  aria-label="Расположение"
                  overflow="collapse"
                  messages={{ ancestors: '   ', closeAncestors: 'Закрыть разделы' }}
                >
                  <BreadcrumbLink href="#engineering">Инженерный отдел</BreadcrumbLink>
                  <BreadcrumbLink href="#runbooks">Инструкции</BreadcrumbLink>
                  <BreadcrumbPage>Восстановление из резервной копии</BreadcrumbPage>
                </Breadcrumb>
              </UnicaProvider>
            </AppShellHeader>
          }
        >
          Work area
        </AppShellStage>
      </AppShell>
      <div
        data-testid="compact-slot"
        style={{ inlineSize: 'min(100%, var(--example-trail-width, 205px))' }}
      >
        <StrictMode>
          <Breadcrumb aria-label="Engineering path" overflow="collapse">
            <BreadcrumbLink href="#engineering">Engineering</BreadcrumbLink>
            <StatefulAncestor />
            {hasCurrent && <BreadcrumbPage>Restore from snapshot backup</BreadcrumbPage>}
          </Breadcrumb>
        </StrictMode>
      </div>
      <UnicaProvider scrollbars="auto-hide">
        <div style={{ inlineSize: 182 }} data-unica-scrollbars="auto-hide">
          <Breadcrumb aria-label="Growing path" overflow="collapse">
            <BreadcrumbLink href="#workspace">Workspace</BreadcrumbLink>
            <BreadcrumbLink href="#systems" disabled={!hasRoute}>
              Systems
            </BreadcrumbLink>
            {hasCurrent &&
              Array.from('ABCDEFGHIJKL', (name) => <span key={name}>Section {name}</span>)}
            <BreadcrumbLink href="#guides">Recovery guides</BreadcrumbLink>
            {hasCurrent && <BreadcrumbPage>Backup</BreadcrumbPage>}
          </Breadcrumb>
        </div>
      </UnicaProvider>
      <div
        data-testid="static-slot"
        style={{ inlineSize: 'min(100%, var(--example-trail-width, 140px))' }}
      >
        <Breadcrumb aria-label="Static path" overflow="collapse" separator={null}>
          <span>Engineering</span>
          <span>Documentation</span>
          <BreadcrumbPage>Restore from snapshot backup</BreadcrumbPage>
        </Breadcrumb>
      </div>
      <form
        aria-label="Document form"
        style={{ inlineSize: 'min(100%, var(--example-trail-width, 220px))' }}
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}
      >
        <Breadcrumb
          key={location}
          aria-label="Document path"
          overflow="collapse"
          onClick={(event) => {
            if (event.target instanceof HTMLAnchorElement && event.target.hash === '#restricted') {
              event.preventDefault();
            }
          }}
        >
          <BreadcrumbLink href="#home" iconOnly aria-label="Workspace">
            <Icon usage="slot" icon={HouseIcon} />
          </BreadcrumbLink>
          <span>Quality records</span>
          <BreadcrumbLink disabled>Archived guides</BreadcrumbLink>
          <ReplaceableAncestor />
          {hasRoute && (
            <BreadcrumbLink asChild>
              <a
                href="#routed"
                onClick={(event) => {
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                    event.preventDefault();
                    setLocation('New guide');
                  }
                }}
              >
                Accept new location
              </a>
            </BreadcrumbLink>
          )}
          <BreadcrumbLink href="./index.html" download="guide.html">
            Download guide
          </BreadcrumbLink>
          <BreadcrumbLink href="#restricted">Restricted guide</BreadcrumbLink>
          <BreadcrumbPage>{location}</BreadcrumbPage>
        </Breadcrumb>
        <button type="submit">Submit document</button>
        <output data-testid="compact-submits">{submits}</output>
      </form>
      <div style={{ inlineSize: 100 }}>
        <Breadcrumb overflow="collapse" aria-label="One location">
          <BreadcrumbPage>IncidentResponseAndRecovery</BreadcrumbPage>
        </Breadcrumb>
        <Breadcrumb overflow="collapse" aria-label="Two locations">
          <BreadcrumbLink href="#home">Engineering</BreadcrumbLink>
          <BreadcrumbLink href="#runbooks">Regional recovery</BreadcrumbLink>
        </Breadcrumb>
        <Breadcrumb overflow="collapse" aria-label="No location">
          {null}
        </Breadcrumb>
      </div>
      <div id="runbooks">Runbooks destination</div>
      <div style={{ inlineSize: 150 }}>
        <Breadcrumb overflow="collapse" separator={null} size="l" aria-label="Spaced path">
          {['A', 'B', 'C', 'D'].map((key) => (
            <BreadcrumbLink key={key} href={'#' + key}>
              {key}
            </BreadcrumbLink>
          ))}
        </Breadcrumb>
      </div>
    </>
  );
}
