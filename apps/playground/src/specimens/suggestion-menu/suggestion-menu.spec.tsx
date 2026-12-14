import { defineComponent } from '../../workbench/types.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import {
  PinnedSuggestions,
  SuggestionEditor,
  SuggestionsInDialog,
} from './suggestion-menu.examples.js';

export default defineComponent({
  id: 'suggestion-menu',
  title: 'SuggestionMenu',
  status: 'UI',
  category: 'Overlays',
  summary: 'Offer candidates at an editor caret while the editor keeps keyboard focus.',
  componentName: 'SuggestionMenu',
  props: {
    trigger: {
      kind: 'enum',
      group: 'Editor example',
      description: 'Choose the token recognized by the sample editor.',
      default: '/',
      demo: true,
      choices: [
        { value: '/', label: 'Slash command' },
        { value: '@', label: 'Team mention' },
      ],
    },
    results: {
      kind: 'enum',
      group: 'Editor example',
      description: 'Choose availability in the sample candidate catalog.',
      default: 'available',
      demo: true,
      choices: [{ value: 'available' }, { value: 'unavailable' }, { value: 'empty' }],
    },
    onChoose: {
      kind: 'action',
      group: 'Interaction',
      description: 'Reports the confirmed candidate key.',
      publicType: '(key: string) => void',
      code: 'handleChoose',
    },
  },
  code: () => `import { SuggestionMenu, useSuggestionNavigation } from '@docouno/unica';

const navigation = useSuggestionNavigation({ open, options, onChoose, onDismiss });
return <>
  <textarea ref={setEditor} {...navigation.editorProps}
    onKeyDown={event => {
      if (navigation.handleKey(event.nativeEvent)) event.preventDefault();
    }} />
  <SuggestionMenu {...navigation.menuProps} anchor={{ editor, getAnchor: readCaretRect }}
    label="Blocks" emptyMessage="No matching blocks" />
</>;`,
  render: withOverlaySurface(
    ({ values, ctx }) =>
      ctx.tab === 'states' ? (
        <PinnedSuggestions ctx={ctx} state={values.results} trigger={values.trigger} />
      ) : (
        <SuggestionEditor
          key={values.trigger}
          ctx={ctx}
          trigger={values.trigger}
          delivery={values.results === 'available' ? 'ready' : values.results}
        />
      ),
    'border-box',
  ),
  states: [
    {
      id: 'results',
      title: 'Results and availability',
      rows: 'results',
      cols: 'trigger',
      caption:
        'Pinned candidate lists show an active row, unavailable choices and the empty message.',
    },
  ],
  cases: [
    {
      id: 'slash',
      title: 'Insert a block at the caret',
      kind: 'behavior',
      mode: 'live',
      reset: true,
      caption:
        'Type / on a new line. Move through the options with the arrow keys, then press Enter or click a row to insert the block. Tab exits to Follow-up.',
      controls: {
        delivery: {
          kind: 'enum',
          label: 'Candidate updates',
          default: 'ready',
          choices: [
            { value: 'ready', label: 'Available choices' },
            { value: 'unavailable', label: 'Unavailable choices' },
            { value: 'refresh', label: 'Reorder, then empty' },
          ],
        },
      },
      render: withOverlaySurface(({ ctx }) => {
        const delivery = ctx.story?.controls.delivery;
        return (
          <SuggestionEditor
            ctx={ctx}
            delivery={delivery === 'unavailable' || delivery === 'refresh' ? delivery : 'ready'}
          />
        );
      }, 'border-box'),
    },
    {
      id: 'materials',
      title: 'Open panels',
      kind: 'surface',
      mode: 'pinned',
      surface: 'overlay',
      overlayStage: true,
      render: ({ ctx }) => <PinnedSuggestions ctx={ctx} state="available" trigger="/" />,
    },
  ],
  compositions: [
    {
      id: 'mention',
      title: 'Mention a team in a comment',
      mode: 'live',
      caption:
        'Type @ and part of a team name. The editor replaces that token and keeps the caret in the comment.',
      code: `import { SuggestionEditor } from './suggestion-menu.examples.js';

<SuggestionEditor trigger="@" />`,
      render: withOverlaySurface(
        ({ ctx }) => <SuggestionEditor ctx={ctx} trigger="@" />,
        'border-box',
      ),
    },
    {
      id: 'dialog',
      title: 'Suggestions inside a dialog',
      mode: 'live',
      caption:
        'Open the editor and type /. Escape closes the list first. A second Escape closes the dialog.',
      code: `import { Button, Modal, ModalBody, ModalContent, ModalHeader, ModalTitle, ModalTrigger } from '@docouno/unica';
import { SuggestionEditor } from './suggestion-menu.examples.js';

<Modal>
  <ModalTrigger asChild><Button>Edit release note</Button></ModalTrigger>
  <ModalContent width="s">
    <ModalHeader><ModalTitle>Release note</ModalTitle></ModalHeader>
    <ModalBody><SuggestionEditor /></ModalBody>
  </ModalContent>
</Modal>`,
      render: SuggestionsInDialog,
    },
  ],
});
