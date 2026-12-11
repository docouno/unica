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
  Text,
} from '@docouno/unica';
import { useId } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { PageHeader } from '../../prototypes/page-header/page-header.proto.js';
import { SectionLayout } from '../../prototypes/section-layout/section-layout.proto.js';
import { SettingsSection } from '../../prototypes/settings-section/settings-section.proto.js';
import type { PreviewContext } from '../../workbench/types.js';
import './section-layout.examples.css';

const sections = [
  { title: 'Profile', label: 'Display name', initial: 'Release team' },
  { title: 'Appearance', label: 'Workspace name in the header', initial: 'Engineering' },
  { title: 'Notifications', label: 'Digest address', initial: 'releases@example.com' },
  { title: 'Security', label: 'Security contact', initial: 'security@example.com' },
  { title: 'Devices', label: 'Device label prefix', initial: 'ENG' },
  { title: 'Connected apps', label: 'Integration owner', initial: 'Platform operations' },
  { title: 'API keys', label: 'Default key label', initial: 'Release automation' },
  { title: 'Service accounts', label: 'Account prefix', initial: 'release-' },
  { title: 'Sessions', label: 'Session policy reference', initial: 'Workstation policy' },
  { title: 'Audit log', label: 'Audit delivery address', initial: 'audit@example.com' },
  { title: 'Data exports', label: 'Export filename prefix', initial: 'eng-archive' },
  { title: 'Recovery', label: 'Recovery address', initial: 'recovery@example.com' },
] as const;

export function SectionNavigation({
  id,
  long = false,
}: {
  readonly id: string;
  readonly long?: boolean;
}) {
  const links = long ? sections : sections.slice(0, 3);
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
  const editors = long ? sections : sections.slice(0, 3);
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
          <div
            className="section-layout-study-stage"
            data-sticky-trial={ctx.story?.controls.placement === 'sticky' ? '' : undefined}
          >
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
