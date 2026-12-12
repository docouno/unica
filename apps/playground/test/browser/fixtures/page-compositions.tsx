import {
  Button,
  FormField,
  Input,
  NavItem,
  NavList,
  PageHeader,
  SectionLayout,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
  Skeleton,
} from '@docouno/unica';
import { useState } from 'react';

function Schedule({ visible }: { visible: boolean }) {
  return visible ? <SettingsRow label="Schedule">Weekly</SettingsRow> : null;
}

export default function PageCompositions() {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        mark={<span>W</span>}
        title="Platform engineering and documentation settings"
        status={
          expanded ? (
            <Skeleton id="status-placeholder" width={72} height={20} />
          ) : (
            <span role="status">Synced</span>
          )
        }
        description="Manage workspace preferences."
        meta={<span>24 members</span>}
        actions={
          <>
            <Button>Invite</Button>
            <Button variant="secondary">Export</Button>
          </>
        }
      />
      <SectionLayout
        id="workspace"
        navigation={
          <NavList aria-label="Settings">
            <NavItem value="profile" label="Profile" href="#profile" />
            <NavItem value="delivery" label="Delivery" href="#delivery" />
          </NavList>
        }
      >
        <SettingsSection title="Profile" id="profile">
          <FormField label="Display name">
            <Input defaultValue="Editors" width="full" />
          </FormField>
        </SettingsSection>
      </SectionLayout>
      <SectionLayout id="standalone">
        <SettingsSection
          title="Delivery"
          id="delivery"
          description="Review the current delivery schedule."
          action={<Button onClick={() => setExpanded(!expanded)}>Details</Button>}
        >
          <SettingsGroup id="rows">
            <SettingsRow label="Channel" hidden={!expanded}>
              Email
            </SettingsRow>
            <SettingsRow label="Recipients">Editors</SettingsRow>
            <Schedule visible={expanded} />
            <SettingsRow label="Time" hidden={!expanded}>
              09:00
            </SettingsRow>
            <SettingsRow label="Retention">30 days</SettingsRow>
          </SettingsGroup>
        </SettingsSection>
      </SectionLayout>
    </>
  );
}
