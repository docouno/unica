import { createRef } from 'react';
import {
  AuthCardShell,
  PageHeader,
  SectionLayout,
  SectionNavTrigger,
  SettingsGroup,
  SettingsSection,
} from '../src/index.js';
import type {
  AuthCardShellProps,
  PageHeaderProps,
  SectionLayoutProps,
  SectionNavTriggerProps,
  SettingsGroupLayout,
  SettingsGroupProps,
  SettingsSectionProps,
} from '../src/server.js';

const header: PageHeaderProps = { title: <em>Account</em>, level: 'h1', actions: undefined };
const section: SettingsSectionProps = { title: <strong>Profile</strong>, level: 'h6', action: 0 };
const layout: SettingsGroupLayout = 'fields';
const group: SettingsGroupProps = { layout, children: <input name="name" /> };
const page: SectionLayoutProps = { navigation: undefined, children: <SettingsGroup {...group} /> };
const card: AuthCardShellProps = { title: <span>Welcome</span>, brand: undefined, footer: 0 };

<PageHeader {...header} ref={createRef<HTMLElement>()} />;
<SectionLayout {...page} ref={createRef<HTMLDivElement>()} />;
<SettingsSection {...section} ref={createRef<HTMLElement>()} aria-describedby="hint" />;
<SettingsGroup {...group} ref={createRef<HTMLDivElement>()} layout="rows" />;
<AuthCardShell {...card} ref={createRef<HTMLDivElement>()} />;

// @ts-expect-error Page headers require a heading.
<PageHeader />;
// @ts-expect-error Page actions belong in the actions slot.
<PageHeader title="Account">Save</PageHeader>;
// @ts-expect-error Levels must be native heading tags.
<PageHeader title="Account" level="div" />;
// @ts-expect-error The content column is required.
<SectionLayout navigation={<nav />} />;
// @ts-expect-error The layout has a fixed div root.
<SectionLayout {...page} ref={createRef<HTMLButtonElement>()} />;
// @ts-expect-error A settings section requires its visible title.
<SettingsSection />;
// @ts-expect-error The visible heading supplies the accessible name.
<SettingsSection title="Profile" aria-label="Account" />;
// @ts-expect-error The section owns the reference to its heading.
<SettingsSection title="Profile" aria-labelledby="external" />;
// @ts-expect-error Groups accept rows or fields.
<SettingsGroup {...group} layout="cards" />;
// @ts-expect-error Groups require content.
<SettingsGroup />;
// @ts-expect-error The access card requires a heading even without a form.
<AuthCardShell />;
// @ts-expect-error The shell owns its heading and card content structure.
<AuthCardShell {...card} dangerouslySetInnerHTML={{ __html: 'Welcome' }} />;
// @ts-expect-error The shell always uses the default card.
<AuthCardShell {...card} variant="outline" />;

const trigger: SectionNavTriggerProps = { label: 'Pages', children: 'Account' };
<SectionLayout navigation={(close) => <button onClick={close}>Choose</button>}>
  <SectionNavTrigger {...trigger} ref={createRef<HTMLButtonElement>()} />
</SectionLayout>;
// @ts-expect-error The navigation dialog needs a title.
<SectionNavTrigger>Account</SectionNavTrigger>;
