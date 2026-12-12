export const sections = [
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

export const firstSections = sections.slice(0, 3);

export function profileCode(navigation: boolean) {
  const links = firstSections.map(
    ({ title }, index) => `<NavItem value="${title}" label="${title}" href="#section-${index}" />`,
  );
  const fields = firstSections.map(
    ({ title, label, initial }, index) => `<SettingsSection id="section-${index}" title="${title}">
      <FormField label="${label}" controlId="field-${index}">
        <Input id="field-${index}" name="${title}" defaultValue="${initial}" width="full" />
      </FormField>
    </SettingsSection>`,
  );
  return `<SectionLayout ${
    navigation
      ? `navigation={<NavList aria-label="Workspace settings" defaultValue="Profile">${links.join('')}</NavList>}`
      : ''
  }>
    <form onSubmit={(event) => event.preventDefault()} style={{ display: 'grid', gap: 24 }}>
      ${fields.join('')}
      <div><Button type="reset" variant="secondary" tone="neutral">Reset fields</Button></div>
    </form>
  </SectionLayout>`;
}
