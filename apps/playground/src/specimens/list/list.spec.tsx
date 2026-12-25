import { ReadingQueue } from './reading-queue.js';
import ReadingQueueSource from './reading-queue.tsx?raw';
import { defineComponent } from '../../workbench/types.js';
import { choice, eventProp, toggle } from '../control-props.js';
import { BorderedRecords } from '../disclosure-list/disclosure-list.examples.js';
import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { DocumentList } from './document-list.js';
import documentSource from './document-list.tsx?raw';
import proseSource from './credential-notes.tsx?raw';
import {
  LiveRows,
  OverflowExamples,
  ProseExamples,
  SizeExamples,
  StateExamples,
} from './list.examples.js';
import './list.examples.css';

export default defineComponent({
  id: 'list',
  title: 'List & ListItem',
  category: 'Data',
  status: 'UI',
  summary: 'Native lists for running text and structured rows with independent actions.',
  props: {
    as: choice('Host', 'Choose an unordered or ordered native list.', ['ul', 'ol'], 'ul'),
    size: {
      kind: 'enum',
      group: 'Geometry',
      publicType: 'ListSize',
      default: 'm',
      choices: [
        { value: 'inherit', label: 'Inherit', omit: true },
        { value: 's' },
        { value: 'm' },
        { value: 'l' },
      ],
      description: 'Omit size to inherit surrounding typography with M row geometry.',
    },
    markers: toggle('Geometry', 'Show native markers. The library default is on.'),
    dividers: toggle('Geometry', 'Draw a rule between adjacent visible items.'),
    reserveLeading: toggle('Geometry', 'Reserve a leading column in rows without media.'),
    interaction: {
      ...choice(
        'Main area',
        'Choose the ListItemContent host in this example.',
        ['static', 'command', 'link', 'router'],
        'command',
      ),
      demo: true,
    },
    disclosure: {
      kind: 'enum',
      group: 'Main area',
      publicType: 'boolean',
      default: 'auto',
      choices: [
        { value: 'auto', label: 'Default', omit: true },
        { value: 'true', label: 'Shown' },
        { value: 'false', label: 'Hidden' },
      ],
      description: 'Show or hide the trailing disclosure caret on links and commands.',
    },
    disabled: toggle('Main area', 'Disable a link or command while preserving sibling controls.'),
    'aria-current': {
      kind: 'enum',
      group: 'Main area',
      publicType: "NonNullable<ListItemContentProps['aria-current']>",
      default: '',
      choices: [
        { value: '', label: 'Omitted', omit: true },
        { value: 'page' },
        { value: 'location' },
      ],
      description: 'Mark the first link as the current destination.',
    },
    media: { ...toggle('Content', 'Include ListItemMedia on the first row.'), demo: true },
    description: { ...toggle('Content', 'Include ListItemDescription in both rows.'), demo: true },
    meta: {
      ...toggle('Content', 'Include ListItemMeta with passive timestamps inside ListItemContent.'),
      demo: true,
    },
    actions: { ...toggle('Content', 'Include ListItemActions with a status badge.'), demo: true },
    onOpen: {
      ...eventProp(
        'The sample command and router adapter report which document opened.',
        '(title) => console.log(title)',
      ),
      demo: true,
    },
  },
  constraints: [
    {
      kind: 'ignored',
      when: { interaction: 'static' },
      affects: [
        { key: 'disclosure', value: 'true' },
        { key: 'disclosure', value: 'false' },
      ],
      reason: 'Disclosure carets belong to links and commands.',
    },
    {
      kind: 'ignored',
      when: { interaction: 'static' },
      affects: [{ key: 'disabled', value: true }],
      reason: 'Availability belongs to links and commands.',
    },
    {
      kind: 'ignored',
      when: { interaction: 'static' },
      affects: [
        { key: 'aria-current', value: 'page' },
        { key: 'aria-current', value: 'location' },
      ],
      reason: 'The current destination belongs to links.',
    },
    {
      kind: 'ignored',
      when: { interaction: 'command' },
      affects: [
        { key: 'aria-current', value: 'page' },
        { key: 'aria-current', value: 'location' },
      ],
      reason: 'Commands do not represent the current destination.',
    },
    {
      kind: 'precedence',
      when: { disabled: true },
      affects: [
        { key: 'aria-current', value: 'page' },
        { key: 'aria-current', value: 'location' },
      ],
      reason: 'An unavailable link drops its current indication.',
    },
  ],
  code: ({ 'aria-current': current, ...values }) => `${documentSource}

export function ProjectDocuments() {
  return <DocumentList {...${JSON.stringify({ ...values, current })}} />;
}`,
  render: ({ values: { 'aria-current': current, ...values }, ctx }) => (
    <DocumentList
      {...values}
      current={current}
      subject={{ ...ctx.subject, 'data-list-specimen': '' }}
      surface={ctx.surface}
      onOpen={ctx.action('onOpen')}
    />
  ),
  states: [
    {
      id: 'sizes',
      title: 'Row sizes',
      rows: 'size',
      group: 'dividers',
      caption:
        'Compare S, M and L commands in each divider group. Activate a row to read its document. Row anatomy shows how icons, avatars and trailing facts align at the same sizes.',
    },
  ],
  cases: [
    {
      id: 'anatomy',
      title: 'Row anatomy',
      mode: 'pinned',
      kind: 'content',
      caption:
        'Compare six static records at compact, standard and spacious sizes. A reserved leading column aligns text with adjacent media, and the trailing fact wraps below when space is limited.',
      render: SizeExamples,
    },
    {
      id: 'states',
      title: 'Action states',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Hover or hold press on a main area and Tab to the current Access policy. Follow the links to their local details or activate Verify connection. Tab to Request access beside the unavailable archive.',
      render: StateExamples,
    },
    {
      id: 'overflow',
      title: 'Long labels and trailing content',
      mode: 'live',
      kind: 'content',
      reset: true,
      caption:
        'Open the retention review for its summary or assign Platform operations with the separate trailing button. The full destination identifier wraps within the available width.',
      render: OverflowExamples,
    },
    {
      id: 'controls',
      title: 'Independent row actions',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Toggle export notifications. Tab from Credential handoff to its actions to get the local link or pin the notes. Verify connection shows the sample result in its own row.',
      render: ({ ctx }) => <LiveRows subject={ctx.subject} surface={ctx.surface} />,
    },
    {
      id: 'overlay',
      title: 'Rows on a floating surface',
      surface: 'overlay',
      overlayStage: true,
      mode: 'live',
      kind: 'surface',
      reset: true,
      caption:
        'Compare the same configuration list on a floating surface and a base card. Each owner keeps its own notifications, pinned notes and verification result.',
      render: ({ ctx }) => <LiveRows subject={ctx.subject} surface={ctx.surface} />,
    },
    {
      id: 'record-frame',
      title: 'Selectable record frame',
      mode: 'live',
      kind: 'behavior',
      reset: true,
      caption:
        'Select either record with its own checkbox. The current link keeps its separate location marker. List uses the same frame used by DisclosureList.',
      render: withOverlaySurface(BorderedRecords, 'border-box'),
    },
  ],
  compositions: [
    {
      id: 'window',
      title: 'A reading queue with 10,000 records',
      mode: 'live',
      reset: true,
      caption:
        'Drag a record or hold it on touch. Focus its move button and press Space, an arrow and Enter to reorder by keyboard.',
      code: ReadingQueueSource.replace('record: (typeof records)[number]', 'record'),
      render: withOverlaySurface(
        ({ ctx }) => (
          <div {...ctx.subject} style={{ width: '100%', minWidth: 0 }}>
            <ReadingQueue />
          </div>
        ),
        'border-box',
      ),
    },
    {
      id: 'service-configuration',
      title: 'Record with menu and switch',
      mode: 'live',
      caption: 'Toggle notifications or open the handoff menu independently of the link.',
      code: `import { useId } from 'react';
import {
  Card, List, ListItem, ListItemActions, ListItemContent, ListItemDescription, ListItemMeta,
  ListItemTitle, Menu, MenuContent, MenuItem, MenuTrigger, Switch,
} from '@docouno/unica';
import '@docouno/unica/styles.css';

export function ServiceConfiguration({ onPin }) {
  const handoff = useId();
  return (
    <Card>
      <List aria-label="Service configuration" markers={false} size="s" dividers>
        <ListItem>
          <ListItemContent>
            <ListItemTitle>Export activity</ListItemTitle>
            <ListItemDescription>Notify the operations team</ListItemDescription>
          </ListItemContent>
          <ListItemActions>
            <Switch size="s" defaultChecked aria-label="Notify the operations team about exports" />
          </ListItemActions>
        </ListItem>
        <ListItem>
          <ListItemContent as="a" href={'#' + handoff} disclosure={false}>
            <ListItemTitle>Credential handoff</ListItemTitle>
            <ListItemDescription>Instructions for the next maintainer</ListItemDescription>
            <ListItemMeta>Updated 2h ago</ListItemMeta>
          </ListItemContent>
          <ListItemActions>
            <Menu size="s">
              <MenuTrigger aria-label="Credential handoff actions">More</MenuTrigger>
              <MenuContent>
                <MenuItem onClick={onPin}>Pin notes</MenuItem>
              </MenuContent>
            </Menu>
          </ListItemActions>
        </ListItem>
      </List>
      <p id={handoff}>
        Keep the previous credential available until verification ends.
      </p>
    </Card>
  );
}`,
      render: ({ ctx }) => <LiveRows subject={ctx.subject} surface={ctx.surface} />,
    },
    {
      id: 'prose',
      title: 'Prose and numbering',
      mode: 'live',
      caption:
        'Follow the handoff notes link within this credential guide. Compare nested bullets, checks numbered 12–14, a reversed audit sequence with an ordinal override, and a markerless list.',
      code: proseSource,
      render: ProseExamples,
    },
  ],
});
