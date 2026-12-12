import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellStage,
  Button,
  FormField,
  Input,
  NavItem,
  NavList,
  PageHeader,
  SectionLayout,
  SectionNavTrigger,
  SettingsSection,
  Text,
} from '@docouno/unica';
import { useId, useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import type { PreviewContext } from '../../workbench/types.js';
import { firstSections, sections } from './sections.js';
import './section-layout.examples.css';

export function SectionNavigation({
  id,
  long = false,
}: {
  readonly id: string;
  readonly long?: boolean;
}) {
  const links = long ? sections : firstSections;
  return (
    <NavList aria-label="Workspace settings" defaultValue={sections[0].title}>
      {links.map(({ title }, index) => (
        <NavItem
          key={title}
          value={title}
          label={title}
          href={`${long ? 'about:srcdoc' : ''}#${id}-${index}`}
        />
      ))}
    </NavList>
  );
}

export function Profile({
  id,
  long = false,
  form,
}: {
  readonly id: string;
  readonly long?: boolean;
  readonly form?: PreviewContext['form'];
}) {
  const editors = long ? sections : firstSections;
  return (
    <form
      {...form}
      className="section-layout-study-form"
      onSubmit={(event) => event.preventDefault()}
    >
      {editors.map(({ title, label, initial }, index) => (
        <SettingsSection key={title} id={`${id}-${index}`} title={title}>
          <FormField label={label} controlId={`${id}-input-${index}`}>
            <Input id={`${id}-input-${index}`} name={title} defaultValue={initial} width="full" />
          </FormField>
        </SettingsSection>
      ))}
      <div>
        <Button type="reset" variant="secondary" tone="neutral">
          Reset fields
        </Button>
      </div>
    </form>
  );
}

export function WidthStudy({ ctx }: { readonly ctx: PreviewContext }) {
  const id = useId();
  const width = Number(ctx.story?.controls.width ?? 760);
  return (
    <div
      style={{ inlineSize: width, maxInlineSize: '100%' }}
      className="section-layout-study-stage"
    >
      <PageHeader title="Workspace settings" />
      <SectionLayout {...ctx.subject} navigation={<SectionNavigation id={id} />}>
        <Profile id={id} form={ctx.form} />
      </SectionLayout>
    </div>
  );
}

export function ShellStudy({ ctx }: { readonly ctx: PreviewContext }) {
  const id = useId();
  const contained = ctx.story?.controls.scroll === 'contained';
  const compact = ctx.story?.controls.height === 'short';
  const height = compact ? 420 : 720;
  return (
    <OverlayExampleFrame ctx={ctx} title="Workspace scrolling preview" height={height}>
      <AppShell
        className="section-layout-study-shell"
        data-scroll-mode={contained ? 'contained' : 'document'}
        scrollMode={contained ? 'contained' : 'document'}
        style={contained ? { blockSize: height } : undefined}
      >
        <AppShellStage
          canvasAs="section"
          canvasLabel="Workspace settings"
          header={<AppShellHeader>Workspace</AppShellHeader>}
          navigation={
            <AppShellAside title="Workspace">
              <Text>Engineering operations</Text>
            </AppShellAside>
          }
        >
          <div className="section-layout-study-stage">
            <PageHeader
              title="Workspace settings"
              description="Manage workspace defaults and recovery."
            />
            <SectionLayout {...ctx.subject} navigation={<SectionNavigation id={id} long />}>
              <Profile id={id} long form={ctx.form} />
            </SectionLayout>
          </div>
        </AppShellStage>
      </AppShell>
    </OverlayExampleFrame>
  );
}

export function LocalPages({ ctx }: { readonly ctx: PreviewContext }) {
  const [page, setPage] = useState('Profile');
  const scope = ctx.story?.controls.placement === 'separate';
  return (
    <div style={{ inlineSize: Number(ctx.story?.controls.width ?? 390), maxInlineSize: '100%' }}>
      <SectionLayout
        {...ctx.subject}
        navigation={(close) => (
          <NavList
            aria-label="Account"
            value={page}
            onActivate={(value) => {
              setPage(value);
              close();
            }}
          >
            <NavItem value="Profile" label="Profile" />
            <NavItem value="Security" label="Security" />
            <NavItem value="Notifications" label="Notifications" count={0} />
          </NavList>
        )}
      >
        <div className="section-layout-study-form">
          <PageHeader
            title={
              scope ? (
                'Account settings'
              ) : (
                <SectionNavTrigger label="Account pages">{page}</SectionNavTrigger>
              )
            }
          />
          {scope && (
            <SectionNavTrigger label="Account pages" compactOnly>
              {page}
            </SectionNavTrigger>
          )}
          <Text>
            {page === 'Profile'
              ? 'Manage your public information.'
              : page === 'Security'
                ? 'Review signed-in devices.'
                : 'Choose how often to receive updates.'}
          </Text>
          <FormField label="Personal note">
            <Input width="full" />
          </FormField>
        </div>
      </SectionLayout>
    </div>
  );
}
