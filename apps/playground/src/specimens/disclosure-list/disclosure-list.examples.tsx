import {
  Badge,
  Button,
  Card,
  CardBody,
  Checkbox,
  FormField,
  Input,
  List,
  Stack,
  Text,
  Title,
} from '@docouno/unica';
import { useId, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';
import {
  CollapsibleRow,
  DisclosureList,
  RecordFrameItem,
} from '../../prototypes/disclosure-list/disclosure-list.proto.js';
import { useStoryAction } from '../../workbench/storyFrameState.js';
import type { PreviewProps } from '../../workbench/types.js';
import './disclosure-list.examples.css';

const archive = 'Audit archive';
const delivery = 'Cross-region delivery and retention verification';

export interface PlaygroundValues {
  readonly defaultOpen: boolean;
  readonly disabled: boolean;
  readonly selectable: boolean;
  readonly selected: boolean;
}

export function RowPlayground({
  ctx,
  values,
}: PreviewProps & { readonly values: PlaygroundValues }): ReactElement {
  return (
    <div className="record-frame-study" data-example-disclosure="">
      <DisclosureList {...ctx.subject} aria-label="Archive checks">
        <CollapsibleRow
          key={String(values.defaultOpen)}
          defaultOpen={values.defaultOpen}
          disabled={values.disabled}
          label={archive}
          selection={
            values.selectable && (
              <Checkbox
                key={String(values.selected)}
                aria-label={`Select ${archive}`}
                defaultChecked={values.selected}
              />
            )
          }
          meta={
            <Badge size="s" status={values.disabled ? 'neutral' : 'success'}>
              {values.disabled ? 'Details locked' : 'Ready'}
            </Badge>
          }
          onOpenChange={ctx.action('onOpenChange')}
        >
          <Text size="body-s" color="secondary">
            <bdi>The latest checksum matched the archive manifest.</bdi>
          </Text>
        </CollapsibleRow>
        <RecordFrameItem label="Retention period" meta="30 days" />
      </DisclosureList>
    </div>
  );
}

export function DisclosureLifecycle({ ctx }: PreviewProps): ReactElement {
  const [open, setOpen] = useState(true);
  const [reverse, setReverse] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [summary, setSummary] = useState('');
  const triggerLocked = ctx.story?.controls.lockTrigger === true;

  useStoryAction(ctx, (id) => {
    if (id === 'reverse') {
      setReverse((previous) => !previous);
    } else if (id === 'open-first' || id === 'close-first') {
      setOpen(id === 'open-first');
    }
  });

  function review(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const records = data.getAll('record').filter((value) => typeof value === 'string');
    const chosen = records.join(', ') || 'None';
    const note = data.get('delivery-note');
    const draft = typeof note === 'string' && note ? note : 'No note';
    const includeTimestamps = data.has('include-timestamps')
      ? 'Include timestamps'
      : 'Omit timestamps';
    setSummary(`Selected records: ${chosen}. Delivery note: ${draft}. ${includeTimestamps}.`);
  }

  const rows = [
    <CollapsibleRow
      key="archive"
      label={archive}
      open={open}
      disabled={triggerLocked}
      onOpenChange={(next) => {
        ctx.action('onOpenChange')(next);
        if (ctx.story?.controls.accept !== false) {
          setOpen(next);
        }
      }}
      selection={<Checkbox aria-label={`Select ${archive}`} name="record" value={archive} />}
      meta={
        <Badge status={triggerLocked ? 'neutral' : 'success'} size="s">
          {triggerLocked ? 'Details locked' : 'Ready'}
        </Badge>
      }
      actions={
        <>
          <Button
            tone="neutral"
            variant="ghost"
            aria-label="Pin audit archive"
            pressed={pinned}
            onPressedChange={setPinned}
          >
            Pin
          </Button>
          <SupportLink />
        </>
      }
    >
      <Stack gap={8}>
        <FormField label="Delivery note">
          <Input
            name="delivery-note"
            defaultValue="Use incremental export"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                setOpen(false);
              }
            }}
          />
        </FormField>
        <Checkbox label="Include timestamps" name="include-timestamps" defaultChecked />
      </Stack>
    </CollapsibleRow>,
    <CollapsibleRow
      key="delivery"
      label={delivery}
      selection={<Checkbox aria-label={`Select ${delivery}`} name="record" value={delivery} />}
      meta={
        <Badge status="warning" size="s">
          Review due
        </Badge>
      }
      actions={<SupportLink />}
    >
      <Text size="body-s" color="secondary">
        <bdi>The next verification covers all replicas and the archival retention window.</bdi>
      </Text>
    </CollapsibleRow>,
  ];

  return (
    <form
      {...ctx.form}
      className="record-frame-study"
      data-example-disclosure=""
      onSubmit={review}
      onReset={() => setSummary('')}
    >
      <DisclosureList {...ctx.subject} aria-label="Verification records">
        {reverse ? [...rows].reverse() : rows}
      </DisclosureList>
      <div className="record-frame-study-actions">
        <Button variant="secondary" tone="neutral" type="submit">
          Review selection
        </Button>
        <Button variant="ghost" tone="neutral" type="reset">
          Reset form
        </Button>
      </div>
      <Text
        as="p"
        size="caption-l"
        color="secondary"
        role="status"
        className="record-frame-study-result"
      >
        {summary && <bdi>{summary}</bdi>}
      </Text>
    </form>
  );
}

function SupportLink(): ReactElement {
  return (
    <Button asChild variant="ghost" tone="neutral">
      <a href="/?item=collapsible">Guide</a>
    </Button>
  );
}

export function SourceCheck({ ctx }: PreviewProps): ReactElement {
  return (
    <div className="record-frame-study" data-example-disclosure="">
      <DisclosureList {...ctx.subject} aria-label="Archive evidence">
        <CollapsibleRow label="Checksum command" defaultOpen meta="SHA-256">
          <CodeBlock language="Shell" source="sha256sum --check audit-archive.sha256" />
        </CollapsibleRow>
        <CollapsibleRow label="Verification schedule" meta="Daily">
          <Text size="body-s" color="secondary">
            <bdi>Scheduled for 01:00 UTC.</bdi>
          </Text>
        </CollapsibleRow>
      </DisclosureList>
    </div>
  );
}

export function AlertTriage({ ctx }: PreviewProps): ReactElement {
  return (
    <Card className="record-frame-study" data-example-disclosure="">
      <CardBody>
        <Stack gap={12}>
          <Title as="h3" size="body-m">
            Delivery observations
          </Title>
          <DisclosureList {...ctx.subject} aria-label="Delivery observations">
            <CollapsibleRow
              label="Delayed replica"
              meta={
                <Badge status="warning" size="s">
                  Investigate
                </Badge>
              }
              actions={<SupportLink />}
              defaultOpen
            >
              <Text size="body-s" color="secondary">
                <bdi>The reporting replica is six minutes behind the primary.</bdi>
              </Text>
            </CollapsibleRow>
            <CollapsibleRow
              label="Scheduled export"
              meta={
                <Badge status="success" size="s">
                  Ready
                </Badge>
              }
            >
              <Text size="body-s" color="secondary">
                <bdi>The export queue has capacity.</bdi>
              </Text>
            </CollapsibleRow>
          </DisclosureList>
        </Stack>
      </CardBody>
    </Card>
  );
}

export function BorderedRecords({ ctx }: PreviewProps): ReactElement {
  const infoId = useId();
  return (
    <div className="record-frame-study" data-example-disclosure="">
      <List
        {...ctx.subject}
        className="record-frame-preview"
        markers={false}
        size="m"
        aria-label="Maintenance records"
      >
        <RecordFrameItem
          label="Export schedule"
          href={`#${infoId}`}
          current
          selection={<Checkbox aria-label="Select Export schedule" />}
          meta="Tue, 01:00 UTC"
        />
        <RecordFrameItem
          label="Audit archive"
          selection={<Checkbox aria-label="Select Audit archive" defaultChecked />}
          meta={
            <Badge status="success" size="s">
              Verified
            </Badge>
          }
          actions={<SupportLink />}
        />
        <RecordFrameItem label="Retention window" meta="30 days" />
      </List>
      <section id={infoId} tabIndex={-1}>
        <Text size="body-s" color="secondary">
          <bdi>Exports run weekly in the maintenance window.</bdi>
        </Text>
      </section>
    </div>
  );
}
