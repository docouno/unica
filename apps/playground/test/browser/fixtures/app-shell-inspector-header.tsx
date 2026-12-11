import { useId, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  AppShell,
  AppShellAside,
  AppShellStage,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
} from '@docouno/unica';

function Inspector({ title, children }: { title: ReactNode; children: ReactNode }): ReactElement {
  return (
    <>
      <AppShellAside hidden title="Hidden inspector">
        Ignored
      </AppShellAside>
      <AppShellAside
        title={title}
        leading={<button type="button">Inspector help</button>}
        actions={<button type="button">Reset filters</button>}
      >
        {children}
        <AppShellAside title="Internal panel">Related filters</AppShellAside>
      </AppShellAside>
    </>
  );
}

export default function AppShellInspectorHeaderFixture(): ReactElement {
  const [kind, setKind] = useState('heading');
  const [name, setName] = useState('Filters');
  const bodyLabelId = useId();
  const externalLabelId = useId();
  const headingLabelId = useId();
  const hasBodyLabel = [
    'body-reference',
    'body-aria-label',
    'body-svg-title',
    'text-reference',
    'heading-reference',
    'heading-idref',
  ].includes(kind);
  let title: ReactNode;
  if (kind === 'heading') {
    title = (
      <h3 data-testid="inspector-heading">
        <span aria-hidden="true">◆</span> {name}
      </h3>
    );
  } else if (
    hasBodyLabel ||
    ['image', 'graphic', 'svg-title', 'external-reference'].includes(kind)
  ) {
    title = (
      <h3
        data-testid="inspector-heading"
        aria-label={kind === 'heading-reference' ? 'Document inspector heading' : undefined}
        aria-labelledby={kind === 'heading-idref' ? headingLabelId : undefined}
      >
        {kind === 'text-reference' && 'Workspace filters'}
        {kind === 'image' ? (
          <img
            data-testid="inspector-title-graphic"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 5h18l-7 8v5l-4 2v-7z' fill='royalblue'/%3E%3C/svg%3E"
            width={24}
            height={24}
            alt={name}
          />
        ) : (
          <svg
            data-testid="inspector-title-graphic"
            aria-label={
              kind === 'body-aria-label'
                ? 'Fallback for icon'
                : kind === 'graphic'
                  ? name || undefined
                  : undefined
            }
            aria-labelledby={
              hasBodyLabel
                ? bodyLabelId
                : kind === 'external-reference'
                  ? externalLabelId
                  : undefined
            }
            role="img"
            width={24}
            height={24}
            viewBox="0 0 24 24"
          >
            {kind === 'svg-title' && <title>{name}</title>}
            {kind === 'body-svg-title' && <title>Fallback from SVG title</title>}
            <path d="M3 5h18l-7 8v5l-4 2v-7z" fill="currentColor" />
          </svg>
        )}
      </h3>
    );
  } else if (kind === 'tabs') {
    title = (
      <TabsList aria-label="Inspector pages">
        <TabsTrigger value="filters">Filters</TabsTrigger>
        <TabsTrigger value="results">Results</TabsTrigger>
      </TabsList>
    );
  }
  const editor = (
    <>
      {hasBodyLabel && (
        <span id={bodyLabelId} data-testid="body-title-label" hidden>
          {name}
        </span>
      )}
      {kind === 'heading-idref' && (
        <span id={headingLabelId} data-testid="heading-title-label" hidden>
          Document inspector heading
        </span>
      )}
      <label>
        Draft <input name="draft" />
      </label>
    </>
  );
  return (
    <>
      <form aria-label="Workspace form" onSubmit={(event) => event.preventDefault()}>
        <AppShell
          data-testid="shell"
          messages={{ inspector: 'Параметры инспектора', closeInspector: 'Закрыть инспектор' }}
          scrollMode="contained"
          style={{ blockSize: 480 }}
        >
          <AppShellStage
            navigation={<AppShellAside title="Workspace">Sections</AppShellAside>}
            inspector={
              kind === 'custom' ? (
                editor
              ) : kind === 'disabled' ? (
                <fieldset disabled>
                  <AppShellAside title="Filters">{editor}</AppShellAside>
                </fieldset>
              ) : kind === 'collapsed' ? (
                <details>
                  <summary>More</summary>
                  <AppShellAside title="Filters">{editor}</AppShellAside>
                </details>
              ) : kind === 'multiple' ? (
                <>
                  <AppShellAside title="First">{editor}</AppShellAside>
                  <AppShellAside title="Second">Preview</AppShellAside>
                </>
              ) : kind === 'tabs' ? (
                <Tabs defaultValue="filters" size="s">
                  <Inspector title={title}>
                    <TabsPanel value="filters">{editor}</TabsPanel>
                    <TabsPanel value="results">Matching documents</TabsPanel>
                  </Inspector>
                </Tabs>
              ) : (
                <Inspector title={title}>{editor}</Inspector>
              )
            }
          >
            Document
          </AppShellStage>
        </AppShell>
      </form>
      {kind === 'external-reference' && <p id={externalLabelId}>External filters</p>}
      <button
        data-testid="translate-title"
        type="button"
        onClick={() => setName('Параметры фильтрации документов')}
      >
        Translate title
      </button>
      <button data-testid="clear-title-name" type="button" onClick={() => setName('')}>
        Clear title name
      </button>
      {[
        'heading',
        'image',
        'graphic',
        'svg-title',
        'body-reference',
        'body-aria-label',
        'body-svg-title',
        'text-reference',
        'heading-reference',
        'heading-idref',
        'external-reference',
        'tabs',
        'empty',
        'custom',
        'multiple',
        'disabled',
        'collapsed',
      ].map((value) => (
        <button
          data-testid={`show-${value}`}
          key={value}
          type="button"
          onClick={() => {
            setKind(value);
            setName('Filters');
          }}
        >
          Show {value}
        </button>
      ))}
    </>
  );
}
