import { Publication } from './inspector-panes.js';
import publicationSource from './inspector-panes.tsx?raw';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { defineComponent } from '../../workbench/types.js';
import { choice, toggle } from '../control-props.js';
import { AppShellPreview } from './app-shell.preview.js';
import { RailLeadingStudy } from './rail-leading.examples.js';
import { InspectorFormExample } from './inspector-form.js';

export default defineComponent({
  id: 'app-shell',
  title: 'AppShell',
  category: 'Workspace',
  status: 'UI',
  componentName: 'AppShell',
  summary: 'The workspace frame, canvas and responsive panels.',
  preview: {
    defaultTheme: 'soft-light',
    fitViewport: true,
    caption: 'Switch Width to see where the frame places its panels.',
  },
  props: {
    scrollMode: choice(
      'AppShell',
      'Choose the shell document or the contained canvas as the scroll owner.',
      ['contained', 'document'],
      'contained',
    ),
    floatingHeader: toggle('Stage', 'Float the stage header above the canvas while it scrolls.'),
    topRail: { ...toggle('Slots', 'Fill the optional top rail slot.'), demo: true },
    subbar: { ...toggle('Slots', 'Fill the optional subbar slot.'), demo: true },
    panels: {
      ...choice(
        'Slots',
        'Choose which regions to fill.',
        ['both', 'navigation', 'inspector', 'none'],
        'both',
      ),
      demo: true,
    },
  },
  render: ({ ctx, values }) => (
    <AppShellPreview
      ctx={ctx}
      side={values.panels}
      scrollMode={values.scrollMode}
      floatingHeader={values.floatingHeader}
      withTopRail={values.topRail}
      withSubbar={values.subbar}
    />
  ),
  code: (values) => {
    const navigation = values.panels === 'both' || values.panels === 'navigation';
    const inspector = values.panels === 'both' || values.panels === 'inspector';
    const size = values.scrollMode === 'contained' ? " style={{ blockSize: '28rem' }}" : '';
    return `<AppShell scrollMode="${values.scrollMode}"${size}${
      values.topRail ? ' topRail={<AppShellTopRail>Fieldwork</AppShellTopRail>}' : ''
    }>
  <AppShellStage
    header={<AppShellHeader>Notebook</AppShellHeader>}${
      values.floatingHeader ? '\n    floatingHeader' : ''
    }${values.subbar ? '\n    subbar={<AppShellSubbar>Spring interviews</AppShellSubbar>}' : ''}${
      navigation
        ? '\n    navigation={<AppShellAside title="Documents">Fieldwork notes</AppShellAside>}'
        : ''
    }${inspector ? '\n    inspector={<AppShellAside title="Document properties">Interview notes</AppShellAside>}' : ''}
  >
    <h1>Interview notes</h1>
  </AppShellStage>
</AppShell>`;
  },
  cases: [
    {
      id: 'rail-leading',
      title: 'Leading slot preview in the workspace rail',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Use a wide preview to compare the Library icon and Account avatar. At compact widths open Navigation and expand Workspace sections to reach the same Account action.',
      controls: { portrait: { kind: 'boolean', label: 'Use a portrait', default: false } },
      render: ({ ctx }) => <RailLeadingStudy ctx={ctx} />,
    },
    {
      id: 'rail-leading-sheet',
      title: 'Leading slot preview in the Navigation sheet',
      kind: 'behavior',
      mode: 'live',
      caption:
        'Open Account in this rail-only sheet. Escape closes Account details first and then closes Navigation.',
      render: ({ ctx }) => <RailLeadingStudy ctx={ctx} sheet />,
    },
    {
      id: 'responsive',
      title: 'Inspector dock and drawer',
      kind: 'behavior',
      mode: 'live',
      caption:
        'At 360 px, open Inspector and press Escape to return to the opener. At 1280 px, Inspector docks beside the canvas. Drag its seam to resize it.',
      render: ({ ctx }) => <AppShellPreview ctx={ctx} side="inspector" />,
    },
    {
      id: 'navigation',
      title: 'Navigation dock and drawer',
      kind: 'behavior',
      mode: 'live',
      caption:
        'At 360 px, open Navigation from the header. At 1280 px, collapse its dock to give the canvas more space.',
      render: ({ ctx }) => <AppShellPreview ctx={ctx} side="navigation" />,
    },
    {
      id: 'floating-header',
      title: 'Floating header',
      kind: 'behavior',
      mode: 'live',
      caption: 'Scroll the canvas to see its header float above the notes.',
      render: ({ ctx }) => <AppShellPreview ctx={ctx} side="none" floatingHeader />,
    },
  ],
  compositions: [
    {
      id: 'account-leading',
      title: 'Account avatar and popover',
      mode: 'live',
      caption: 'Design preview of the leading slot using the shipped shell, tooltip, and popover.',
      render: ({ ctx }) => <RailLeadingStudy ctx={ctx} />,
      code: `<AppShellLeftRail aria-label="Workspace sections" footer={(mode) => (
  <Popover>
    <PopoverTrigger asChild>
      <RailLeadingItem mode={mode} label="Account"
        leading={<Avatar size="xs" name="Release engineer" alt="" />} />
    </PopoverTrigger>
    <PopoverContent side={mode === 'rail' ? 'end' : 'bottom'} aria-label="Account details">
      <PopoverBody>Release engineer</PopoverBody>
    </PopoverContent>
  </Popover>
)}>
  {(mode) => <RailLeadingItem mode={mode} label="Library" href="?item=03-document-collection"
    leading={<Icon icon={BookOpenIcon} usage="slot" size="m" />} />}
</AppShellLeftRail>`,
    },
    {
      id: 'panes',
      title: 'Two scrolling sections in one inspector',
      mode: 'live',
      caption:
        'Open the inspector on narrow screens. Scroll Details and Files separately, then switch tabs. The inspector has one close control.',
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Publication inspector" height={480} modal>
          <Publication shellProps={ctx.subject} />
        </OverlayExampleFrame>
      ),
      code: publicationSource,
    },
    {
      id: 'inspector-form',
      title: 'Find an invalid field in a closed inspector',
      mode: 'live',
      caption:
        'Choose Publish document with the required Reference code empty. Inspector opens and focuses that field.',
      render: ({ ctx }) => (
        <OverlayExampleFrame ctx={ctx} title="Inspector validation" height={520} modal>
          <InspectorFormExample subject={ctx.subject} />
        </OverlayExampleFrame>
      ),
      code: `import { useId, useRef, useState } from 'react';
import { AppShell, AppShellAside, AppShellStage, Button, Input, PropertyRow } from '@docouno/unica';

export function DocumentMetadata() {
  const formId = useId();
  const fieldId = useId();
  const field = useRef(null);
  const presentation = useRef(null);
  const awaitingField = useRef(false);
  const [collapsed, setCollapsed] = useState(true);
  const [panel, setPanel] = useState(null);

  function focusInvalidField(mode) {
    presentation.current = mode;
    if (!awaitingField.current || (mode !== 'dock-open' && mode !== 'drawer-open')) return;
    awaitingField.current = false;
    const input = field.current;
    if (input?.ownerDocument.hasFocus() && !input.validity.valid) input.focus();
  }

  function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      awaitingField.current = true;
      if (presentation.current === 'dock-collapsed') setCollapsed(false);
      else if (presentation.current === 'drawer-closed') setPanel('inspector');
      else focusInvalidField(presentation.current);
    }
  }

  return (
    <AppShell>
      <AppShellStage
        inspectorCollapsed={collapsed}
        onInspectorCollapsedChange={setCollapsed}
        compactPanel={panel}
        onCompactPanelChange={setPanel}
        inspector={
          <AppShellAside title="Publishing details" onPresentationChange={focusInvalidField}>
            <PropertyRow label="Reference code" controlId={fieldId}>
              <Input ref={field} id={fieldId} name="referenceCode" form={formId} required />
            </PropertyRow>
          </AppShellAside>
        }
      >
        <form id={formId} noValidate onSubmit={save}>
          <Button type="submit">Publish document</Button>
        </form>
      </AppShellStage>
    </AppShell>
  );
}`,
    },
  ],
});
