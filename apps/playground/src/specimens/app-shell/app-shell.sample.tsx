import '@docouno/unica/styles.css';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  AppShellSubbar,
  AppShellTopRail,
  Text,
  Title,
} from '@docouno/unica';
import type { ReactElement } from 'react';
import './app-shell.examples.css';

export interface ShellSampleProps {
  readonly side?: 'both' | 'navigation' | 'inspector' | 'none';
  readonly scrollMode?: 'document' | 'contained';
  readonly floatingHeader?: boolean;
  readonly withTopRail?: boolean;
  readonly withSubbar?: boolean;
}

export function ShellSample({
  side = 'both',
  scrollMode = 'contained',
  floatingHeader = false,
  withTopRail = false,
  withSubbar = false,
  subject,
}: ShellSampleProps & {
  readonly subject?: { readonly 'data-wb-subject': '' };
} = {}): ReactElement {
  return (
    <AppShell
      {...subject}
      scrollMode={scrollMode}
      style={{ blockSize: scrollMode === 'contained' ? '100%' : undefined }}
      topRail={withTopRail && <AppShellTopRail>Fieldwork</AppShellTopRail>}
    >
      <AppShellStage
        canvasAs="section"
        canvasLabel="Workspace content"
        floatingHeader={floatingHeader}
        header={<AppShellHeader>Notebook</AppShellHeader>}
        subbar={withSubbar && <AppShellSubbar>Spring interviews</AppShellSubbar>}
        navigationResizable
        inspectorResizable
        defaultNavigationWidth={216}
        defaultInspectorWidth={252}
        navigation={
          (side === 'navigation' || side === 'both') && (
            <AppShellAside title="Documents">
              <Text size="body-s">Fieldwork notes</Text>
            </AppShellAside>
          )
        }
        inspector={
          (side === 'inspector' || side === 'both') && (
            <AppShellAside title="Document properties">
              <Text size="body-s">Interview notes</Text>
            </AppShellAside>
          )
        }
      >
        <article className="shell-study-canvas">
          <Title as="h1" size="heading-m">
            Interview notes
          </Title>
          <Text as="p" color="secondary">
            Notes from the first six field interviews.
          </Text>
          {floatingHeader && (
            <section className="shell-study-scroll-copy" aria-label="Interview findings">
              <Text as="p">Most participants saved a draft before sharing an interview.</Text>
              <Text as="p">
                Reviewers returned to the notes to compare changes between sessions.
              </Text>
              <Text as="p">The next round will focus on how people find an older draft.</Text>
            </section>
          )}
        </article>
      </AppShellStage>
    </AppShell>
  );
}
