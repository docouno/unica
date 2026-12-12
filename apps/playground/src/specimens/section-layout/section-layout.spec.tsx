import { Alert, AlertTitle, SectionLayout, Text, Title } from '@docouno/unica';
import { useId } from 'react';
import { defineComponent } from '../../workbench/types.js';
import { choice } from '../control-props.js';
import { profileCode } from './sections.js';
import {
  LocalPages,
  Profile,
  SectionNavigation,
  ShellStudy,
  WidthStudy,
} from './section-layout.examples.js';

export default defineComponent({
  id: 'section-layout',
  title: 'SectionLayout',
  category: 'Layout',
  status: 'UI',
  summary: 'Local navigation and content that rearrange within the available space.',
  form: 'inline',
  props: {
    navigation: {
      kind: 'slot',
      group: 'Content',
      default: 'links',
      publicType: 'ReactNode | ((close: () => void) => ReactNode)',
      description:
        'Optional local navigation. Add SectionNavTrigger in the content for a compact page picker.',
      choices: [{ value: 'none' }, { value: 'links', label: 'Settings links' }],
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
          navigation={values.navigation === 'links' && <SectionNavigation id={id} />}
        >
          <Profile id={id} form={ctx.form} />
        </SectionLayout>
      </div>
    );
  },
  code: ({ navigation }) =>
    `import { Button, FormField, Input, NavItem, NavList, SectionLayout, SettingsSection } from '@docouno/unica';

${profileCode(navigation === 'links')}`,
  states: [
    { id: 'navigation', title: 'Width and navigation presence', rows: 'width', cols: 'navigation' },
  ],
  cases: [
    {
      id: 'local-pages',
      title: 'Choose the active page from its heading',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Try the chevron, then widen the frame. Use a separate button when the heading names the whole section. Your note stays in place.',
      reset: true,
      controls: {
        width: {
          kind: 'number',
          label: 'Container frame width',
          default: 390,
          min: 320,
          max: 980,
          step: 10,
        },
        placement: {
          kind: 'enum',
          label: 'Page choice',
          default: 'heading',
          choices: ['heading', 'separate'],
        },
      },
      render: LocalPages,
    },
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
        'Tab through the last link and into the form. Switch scroll modes and preview heights to check that every destination stays reachable.',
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
      code: `<><PageHeader title="Workspace settings" />${profileCode(true)}</>`,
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
      code: '<SectionLayout><Title as="h2" size="heading-s">Data exports</Title><Alert status="info"><AlertTitle>Export access is managed</AlertTitle><Text>The workspace administrator approves export requests.</Text></Alert></SectionLayout>',
    },
  ],
});
