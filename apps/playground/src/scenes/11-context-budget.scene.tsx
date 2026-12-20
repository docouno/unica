import { useId, useState } from 'react';
import { Card, CardBody, Icon, Switch, Text, Title } from '@docouno/unica';
import { BookOpenIcon, FileTextIcon, StackIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { AllocationBar } from '../prototypes/allocation-bar/allocation-bar.proto.js';
import { Meter } from '../prototypes/meter/meter.proto.js';
import { defineScene } from '../workbench/types.js';
import './context-budget.css';

const budget = 5600;
const layers = [
  {
    id: 'role',
    label: 'Role',
    series: 4,
    notes: [
      { name: 'Research assistant', tokens: 960, kind: 'Instructions' },
      { name: 'Source quality checklist', tokens: 480, kind: 'Checklist' },
    ],
  },
  {
    id: 'project',
    label: 'Project',
    series: 1,
    notes: [
      { name: 'Product roadmap', tokens: 1240, kind: 'Pinned note' },
      { name: 'Launch decisions', tokens: 1000, kind: 'Collection' },
    ],
  },
  {
    id: 'personal',
    label: 'Personal',
    series: 3,
    notes: [
      { name: 'Writing preferences', tokens: 480, kind: 'Memory' },
      { name: 'Review checklist', tokens: 240, kind: 'Pinned note' },
      { name: 'Technical glossary', tokens: 400, kind: 'Pinned note' },
      { name: 'Research notebook', tokens: 1000, kind: 'Collection' },
    ],
  },
] as const;
const format = new Intl.NumberFormat('en-US');

function allocate(muted: readonly string[]) {
  let left = budget;
  return layers.map((layer) => {
    let value = 0;
    let excluded = 0;
    const notes = layer.notes.map((note) => {
      const enabled = !muted.includes(note.name);
      const skipped = enabled && note.tokens > left;
      const shortage = note.tokens - left;
      if (skipped) {
        excluded += note.tokens;
      } else if (enabled) {
        value += note.tokens;
        left -= note.tokens;
      }
      return { ...note, enabled, skipped, shortage };
    });
    return { ...layer, notes, value, excluded };
  });
}

function ContextBudget() {
  const noticeId = useId();
  const [selected, select] = useState<string[]>([]);
  const [muted, setMuted] = useState<string[]>([]);
  const snapshot = allocate(muted);
  const visible = snapshot.filter((item) => selected.length === 0 || selected.includes(item.id));
  const blocked = snapshot.flatMap((layer) => layer.notes).find((note) => note.skipped);
  return (
    <div className="context-example">
      <div className="context-intro">
        <Title as="h1" size="heading-l">
          Session context
        </Title>
        <Text as="p" color="muted" size="body-s">
          Choose what the assistant reads when a session starts.
        </Text>
      </div>
      <Card size="m" variant="outline">
        <CardBody>
          <AllocationBar
            items={snapshot}
            max={budget}
            label="Token budget"
            unit="tokens"
            value={selected}
            onValueChange={select}
          />
        </CardBody>
      </Card>
      {visible.map((active) => (
        <section key={active.id}>
          <div className="context-list-title">
            <Title as="h2" size="body-m">
              {active.label} sources
            </Title>
            <Text size="caption-l" color="muted" dir="auto">
              {active.notes.filter((note) => note.enabled && !note.skipped).length} of{' '}
              {active.notes.length} included
            </Text>
          </div>
          <div className="context-list">
            {active.notes.map((note) => (
              <div
                className="context-source"
                key={note.name}
                data-muted={!note.enabled || undefined}
              >
                <Icon
                  icon={
                    note.kind === 'Collection'
                      ? StackIcon
                      : note.kind === 'Memory'
                        ? BookOpenIcon
                        : FileTextIcon
                  }
                  color="muted"
                  size="m"
                />
                <div className="context-source-name">
                  <Text weight="medium" size="body-s">
                    {note.name}
                  </Text>
                  <Text size="caption-l" color="muted">
                    {note.enabled ? note.kind : 'Off'}
                  </Text>
                </div>
                <Meter
                  label={note.name + ' token weight'}
                  value={note.tokens}
                  max={budget}
                  series={active.series}
                  excluded={note.skipped}
                />
                <Switch
                  size="s"
                  aria-label={'Include ' + note.name}
                  aria-describedby={note.skipped ? noticeId : undefined}
                  checked={note.enabled}
                  onCheckedChange={(next) =>
                    setMuted(
                      next ? muted.filter((name) => name !== note.name) : [...muted, note.name],
                    )
                  }
                />
              </div>
            ))}
          </div>
        </section>
      ))}
      <div
        id={noticeId}
        className="context-notice"
        role="status"
        data-warning={!!blocked || undefined}
      >
        {blocked && <Icon icon={WarningCircleIcon} size="s" color="warning" />}
        <Text color="inherit" size="body-s" dir="auto">
          {blocked
            ? blocked.name +
              ' is excluded. Free ' +
              format.format(blocked.shortage) +
              ' tokens to include it in full.'
            : 'All enabled sources fit in the budget.'}
        </Text>
      </div>
    </div>
  );
}

export default defineScene({
  id: '11-context-budget',
  title: 'Session context',
  group: 'Knowledge workspace',
  summary: 'Inspect all sources or filter by one or more layers. Each source must fit in full.',
  defaultViewport: 768,
  uses: ['allocation-bar', 'meter', 'switch', 'card', 'icon', 'title', 'text'],
  render: ContextBudget,
});
