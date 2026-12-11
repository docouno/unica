import { choice } from '../control-props.js';
import { Alert, AlertTitle, Text, Title } from '@docouno/unica';
import { useId } from 'react';
import { SectionLayout } from '../../prototypes/section-layout/section-layout.proto.js';
import { defineComponent } from '../../workbench/types.js';
import { Profile, SectionNavigation, ShellStudy, WidthStudy } from './section-layout.examples.js';

export default defineComponent({
  id: 'section-layout',
  title: 'SectionLayout',
  category: 'Layout',
  status: 'Proto',
  summary: 'Local navigation and content that rearrange within the available space.',
  form: 'inline',
  props: {
    navigation: {
      kind: 'boolean',
      group: 'Preview',
      default: true,
      demo: true,
      description: 'Show local navigation.',
    },
    width: {
      ...choice(
        'Preview',
        'Constrain the layout independently of the preview width.',
        ['wide', 'narrow'],
        'wide',
      ),
      demo: true,
    },
  },
  render: function Preview({ ctx, values }) {
    const id = useId();
    return (
      <div style={{ inlineSize: values.width === 'wide' ? 760 : 390, maxInlineSize: '100%' }}>
        <SectionLayout
          {...ctx.subject}
          navigation={values.navigation && <SectionNavigation id={id} />}
        >
          <Profile id={id} form={ctx.form} />
        </SectionLayout>
      </div>
    );
  },
  code: ({ navigation }) => `import { NavItem, NavList, Title } from '@docouno/unica';
import { SectionLayout } from './section-layout.proto.js';

<SectionLayout${navigation ? ' navigation={<NavList label="Workspace settings"><NavItem value="profile" label="Profile" href="#profile" /></NavList>}' : ''}>
  <section id="profile"><Title as="h2">Profile</Title></section>
</SectionLayout>`,
  states: [
    { id: 'navigation', title: 'Width and navigation presence', rows: 'width', cols: 'navigation' },
  ],
  cases: [
    {
      id: 'local-width',
      title: 'Resize the section in place',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Use a wide preview. Change the local width and see the same form values and links in both layouts.',
      reset: true,
      controls: {
        width: {
          kind: 'number',
          label: 'Container frame width',
          default: 760,
          min: 340,
          max: 1000,
          step: 10,
        },
      },
      render: WidthStudy,
    },
    {
      id: 'scroll',
      title: 'Long navigation in both shell scroll modes',
      kind: 'behavior',
      mode: 'live',
      caption:
        'In-flow is the design candidate. At a wide preview width, compare the sticky trial and tab through the last link in short and tall views.',
      controls: {
        scroll: {
          kind: 'enum',
          label: 'Shell scroll',
          choices: ['document', 'contained'],
          default: 'document',
        },
        height: {
          kind: 'enum',
          label: 'Preview height',
          choices: ['short', 'tall'],
          default: 'short',
        },
        placement: {
          kind: 'enum',
          label: 'Navigation placement',
          choices: ['in-flow', 'sticky'],
          default: 'in-flow',
        },
      },
      render: ShellStudy,
    },
  ],
  compositions: [
    {
      id: 'profile',
      title: 'Navigation and a settings form',
      mode: 'live',
      render: WidthStudy,
      code: '<><PageHeader title="Workspace settings" /><SectionLayout navigation={<NavList label="Workspace settings"><NavItem value="profile" label="Profile" href="#profile" /></NavList>}><SettingsSection id="profile" title="Profile"><FormField label="Display name" controlId="name"><Input id="name" name="name" /></FormField></SettingsSection></SectionLayout></>',
    },
    {
      id: 'notice',
      title: 'Content with no local rail',
      mode: 'pinned',
      render: ({ ctx }) => (
        <SectionLayout {...ctx.subject}>
          <Title as="h2" size="heading-s">
            Data exports
          </Title>
          <Alert status="info">
            <AlertTitle>Export access is managed</AlertTitle>
            <Text>The workspace administrator approves export requests.</Text>
          </Alert>
        </SectionLayout>
      ),
      code: '<SectionLayout><Title as="h2">Data exports</Title><Alert status="info"><AlertTitle>Export access is managed</AlertTitle></Alert></SectionLayout>',
    },
  ],
});
