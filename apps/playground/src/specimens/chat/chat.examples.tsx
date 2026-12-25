import { Avatar, Blockquote, Button, CopyButton, IconButton, Text, Title } from '@docouno/unica';
import {
  BookOpenIcon,
  BookOpenTextIcon,
  CheckIcon,
  PencilSimpleLineIcon,
  ChatsCircleIcon,
  ArrowClockwiseIcon,
  PaperclipIcon,
} from '@phosphor-icons/react';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { MessageDraft, checklist as section } from './message-draft.js';
import type { DraftMessage, ReplyMode } from './message-draft.js';
import { completedRun, workMs, revealedText, useReviewPlayback } from './review-playback.js';
import type { ReviewRun } from './review-playback.js';
import '../../prototypes/chat/chat.css';
import {
  ChatActivity,
  ChatDisclosure,
  ChatMessage,
  ChatTranscript,
  ChatJump,
  ChatResult,
  ChatRevision,
  TaskPlan,
} from '../../prototypes/chat/chat.proto.js';

const oldLine = 'Email support once the release is live.';
const newLine = 'Post the release link in the support channel before rollout.';
type EditState = 'proposed' | 'applied' | 'dismissed' | 'outdated';

function SupportSource(): ReactElement {
  return (
    <ChatDisclosure
      className="chat-source"
      label={
        <span>
          <BookOpenTextIcon />
          Support handoff <small> · Decision log</small>
        </span>
      }
    >
      <Blockquote dir="auto">
        “Post the release link in the support channel before rollout so the on-call team can review
        it.”
      </Blockquote>
    </ChatDisclosure>
  );
}

const supportAnswer =
  'The handoff moved to the support channel and now happens before rollout. The checklist still asks for an email afterward.';
const currentAnswer =
  'The support step now matches the handoff decision. The support channel receives the release link before rollout.';
const reviewSteps = [
  { at: 0, label: 'Find the current instructions', detail: 'Opened Release checklist.' },
  {
    at: 1400,
    label: 'Check the handoff decision',
    detail: 'Read the rollout decision in Support handoff.',
  },
  { at: 3100, label: 'Compare the timing and channel', detail: 'Compared the timing and channel.' },
];

export function ReviewPlan({ run }: { run: ReviewRun }): ReactElement {
  const [open, setOpen] = useState(true);
  return (
    <ChatResult>
      <PlanSteps run={run} open={open} onOpenChange={setOpen} />
    </ChatResult>
  );
}

function PlanSteps({
  run,
  open,
  onOpenChange,
}: {
  run: ReviewRun | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): ReactElement {
  const stopped = run?.status === 'stopped';
  return (
    <TaskPlan
      title="Review plan"
      open={open}
      onOpenChange={onOpenChange}
      tasks={reviewSteps.map(({ label, at }, i) => {
        const state =
          run && run.elapsed >= (reviewSteps[i + 1]?.at ?? workMs)
            ? 'done'
            : !run || run.elapsed < at
              ? 'waiting'
              : stopped
                ? 'blocked'
                : 'active';
        return {
          id: label,
          label,
          state,
          statusLabel: {
            done: 'Done',
            waiting: 'Pending',
            blocked: 'Stopped',
            active: 'In progress',
          }[state],
        };
      })}
    />
  );
}

export function ReviewDetails(): ReactElement {
  const { runs, activeId, start, stop } = useReviewPlayback(workMs);
  const run = runs[0];
  const [open, setOpen] = useState(true);
  const complete = run?.status === 'complete';
  return (
    <div className="chat-plan-demo">
      <ChatResult
        actions={
          activeId !== undefined ? (
            <Button size="s" variant="secondary" onClick={stop}>
              Stop review
            </Button>
          ) : (
            <Button
              size="s"
              tone="accent"
              variant="secondary"
              onClick={() => {
                setOpen(true);
                start(0, false);
              }}
            >
              {run ? 'Run again' : 'Start review'}
            </Button>
          )
        }
      >
        <strong>Check the release handoff</strong>
        <PlanSteps run={run} open={open} onOpenChange={setOpen} />
      </ChatResult>
      {complete && (
        <p>
          <bdi>{supportAnswer}</bdi>
        </p>
      )}
    </div>
  );
}

function WorkSummary({ run }: { run: ReviewRun }): ReactElement {
  const [expanded, setExpanded] = useState<boolean>();
  const events = reviewSteps
    .filter((_, index) => run.elapsed >= (reviewSteps[index + 1]?.at ?? workMs))
    .map((step) => step.detail);
  const busy = run.status === 'working' && run.elapsed < workMs;
  const label =
    run.status === 'stopped'
      ? 'Review stopped'
      : busy
        ? events.length === 0
          ? 'Reading the checklist'
          : events.length === 1
            ? 'Checking the decision'
            : 'Comparing the handoff'
        : 'Compared 2 pages';
  return (
    <ChatActivity
      open={expanded ?? busy}
      onOpenChange={setExpanded}
      events={events}
      busy={busy}
      label={label}
    />
  );
}

function NotebookReply({
  edit,
  onEdit,
  run,
  mode = 'Auto',
  retry,
  busy,
}: {
  edit: EditState;
  onEdit: (next: EditState) => void;
  run: ReviewRun;
  mode?: ReplyMode;
  retry: () => void;
  busy: boolean;
}): ReactElement {
  const matches = run.matches;
  const answer = matches ? currentAnswer : supportAnswer;
  const showEdit = mode === 'Auto' && !matches && run.status === 'complete';
  const visible = revealedText(answer, run);
  return (
    <ChatMessage
      author="Workspace assistant"
      actions={
        run.status !== 'working' && (
          <>
            {visible && (
              <CopyButton
                compact
                label="Copy response"
                text={[
                  visible,
                  run.status === 'complete' ? 'Source: Support handoff' : '',
                  showEdit ? newLine : '',
                ]
                  .filter(Boolean)
                  .join('\n\n')}
              />
            )}
            {edit !== 'applied' && (
              <IconButton
                size="s"
                variant="ghost"
                disabled={busy}
                icon={ArrowClockwiseIcon}
                aria-label="Retry response"
                title="Retry response"
                onClick={retry}
              />
            )}
          </>
        )
      }
      showByline={false}
    >
      <WorkSummary key={run.started} run={run} />
      {visible && (
        <p>
          <bdi>{visible}</bdi>
        </p>
      )}
      {showEdit && (
        <ChatResult
          actions={
            <>
              {edit === 'outdated' ? (
                <span role="status">Superseded by another edit</span>
              ) : edit === 'proposed' ? (
                <>
                  <Button size="s" variant="ghost" onClick={() => onEdit('dismissed')}>
                    Dismiss
                  </Button>
                  <Button
                    size="s"
                    tone="neutral"
                    variant="secondary"
                    onClick={() => onEdit('applied')}
                  >
                    Apply edit
                  </Button>
                </>
              ) : (
                <>
                  <span role="status">
                    {edit === 'applied' ? 'Edit applied' : 'Edit dismissed'}
                  </span>
                  <Button size="s" variant="ghost" onClick={() => onEdit('proposed')}>
                    Undo
                  </Button>
                </>
              )}
            </>
          }
        >
          <div className="chat-edit-heading">
            <PencilSimpleLineIcon />
            {section} · Support
          </div>
          <ChatRevision before={oldLine} after={newLine} />
        </ChatResult>
      )}
    </ChatMessage>
  );
}

function TeamTurns(): ReactElement {
  return (
    <>
      <ChatMessage
        author="Release team"
        time="10:24"
        marker={<Avatar name="Release team" alt="" size="xs" />}
      >
        The checklist still says to email Support after the rollout. Is that current?
      </ChatMessage>
      <ChatMessage
        author="Support"
        time="10:26"
        marker={<Avatar name="Support" alt="" size="xs" />}
      >
        We agreed to review the release link in the channel before rollout.
      </ChatMessage>
      <ChatMessage author="Support" continuation time="10:26">
        That gives the on-call team time to read the notes.
      </ChatMessage>
      <ChatMessage author="You" time="10:27" outgoing>
        Got it. I’ll update the handoff step.
      </ChatMessage>
      <ChatMessage author="You" continuation time="10:28" outgoing>
        Can we use the same channel for the rollback notice?
      </ChatMessage>
      <ChatMessage
        author="Support"
        time="10:29"
        marker={<Avatar name="Support" alt="" size="xs" />}
      >
        Yes, reply to the release link so the updates stay together.
      </ChatMessage>
    </>
  );
}

interface SentTurn extends DraftMessage {
  id: number;
}

export function ConversationStudy({
  notebook = true,
  initialContext = notebook,
  sampleFile,
  pageHeading = false,
  standalone = false,
  formMarker,
  applied,
  onEdit,
}: {
  notebook?: boolean;
  initialContext?: boolean;
  sampleFile?: string | undefined;
  pageHeading?: boolean;
  standalone?: boolean;
  formMarker?: { readonly 'data-wb-form': '' };
  applied?: number | null;
  onEdit?: (id: number | null) => void;
}): ReactElement {
  const Heading = pageHeading ? 'h1' : 'h3';
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [turns, setTurns] = useState<SentTurn[]>([]);
  const sequence = useRef(0);
  const transcript = useRef<HTMLOListElement>(null);
  const following = useRef(true);
  const lastFollow = useRef<number | null>(null);
  const [away, setAway] = useState(false);
  function follow(): void {
    const node = transcript.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
      lastFollow.current = node.scrollTop;
    }
    following.current = true;
    setAway(false);
  }
  const { runs, activeId, start, stop } = useReviewPlayback();
  const assistant = notebook && Boolean(onEdit);
  const hasAppliedEdit = applied !== null && applied !== undefined;
  useLayoutEffect(() => {
    const node = transcript.current;
    if (!node || !assistant) {
      return;
    }
    const observer = new ResizeObserver(() => {
      if (following.current) {
        follow();
      } else {
        setAway(node.scrollHeight - node.clientHeight - node.scrollTop >= 8);
      }
    });
    observer.observe(node);
    for (const child of node.children) {
      observer.observe(child);
    }
    return () => observer.disconnect();
  }, [assistant, turns.length]);
  function send(draft: DraftMessage): void {
    const id = ++sequence.current;
    following.current = true;
    setTurns((previous) => [...previous, { ...draft, id }]);
    if (assistant) {
      start(id, hasAppliedEdit);
    }
  }
  function reply(id: number, mode: ReplyMode): ReactElement | null {
    if (!onEdit) {
      return null;
    }
    return (
      <NotebookReply
        edit={
          applied === id
            ? 'applied'
            : hasAppliedEdit
              ? 'outdated'
              : dismissed.includes(id)
                ? 'dismissed'
                : 'proposed'
        }
        onEdit={(state) => {
          if (state === 'applied') {
            onEdit(id);
          }
          if (state === 'dismissed') {
            setDismissed((previous) => [...previous, id]);
          }
          if (state === 'proposed') {
            if (applied === id) {
              onEdit(null);
            }
            setDismissed((previous) => previous.filter((value) => value !== id));
          }
        }}
        mode={mode}
        run={runs[id] ?? completedRun}
        busy={activeId !== undefined}
        retry={() => {
          following.current = id === sequence.current;
          start(id, hasAppliedEdit);
        }}
      />
    );
  }
  return (
    <section
      className="chat-study"
      data-layout={standalone ? 'composer' : notebook ? 'notebook' : 'team'}
      aria-label={standalone ? 'Composer study' : notebook ? 'Study discussion' : 'Team discussion'}
    >
      {!standalone && (
        <header className="chat-heading">
          <div className="chat-location">
            {notebook ? <BookOpenIcon /> : <ChatsCircleIcon />}
            {notebook ? 'Project notebook' : 'Release team'}
          </div>
          <Heading>{notebook ? 'Release handoff' : 'Rollout discussion'}</Heading>
        </header>
      )}
      {(!standalone || turns.length > 0) && (
        <ChatTranscript
          ref={transcript}
          group={!assistant && !standalone}
          onInspect={(atEnd) => {
            following.current = activeId !== undefined && atEnd;
            lastFollow.current = transcript.current?.scrollTop ?? null;
          }}
          onScroll={(event) => {
            const el = event.currentTarget;
            if (following.current && el.scrollTop === lastFollow.current) {
              return;
            }
            lastFollow.current = null;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
            setAway(!following.current);
          }}
        >
          {!standalone &&
            (assistant ? (
              <>
                <ChatMessage author="You" outgoing showByline={false}>
                  When does Support need the release link?
                </ChatMessage>
                <ChatMessage author="Workspace assistant" showByline={false}>
                  <p>
                    <bdi>Before rollout, so the on-call team can review the notes.</bdi>
                  </p>
                  <SupportSource />
                </ChatMessage>
                <ChatMessage author="You" outgoing showByline={false}>
                  Bring the support step in this checklist up to date with the handoff decision.
                </ChatMessage>
                {reply(0, 'Auto')}
              </>
            ) : (
              <TeamTurns />
            ))}
          {turns.map((turn, index) => (
            <Fragment key={turn.id}>
              <ChatMessage
                author="You"
                time="Now"
                outgoing
                showByline={!assistant}
                continuation={!assistant && index > 0}
              >
                {turn.notes.map((note) => (
                  <small key={note} className="chat-sent-meta">
                    <BookOpenIcon />
                    {note}
                  </small>
                ))}
                <bdi className="chat-sent-text">{turn.text}</bdi>
                {turn.files.map((file, i) => (
                  <small key={i} className="chat-sent-meta">
                    <PaperclipIcon />
                    {file}
                  </small>
                ))}
              </ChatMessage>
              {assistant && reply(turn.id, turn.mode)}
            </Fragment>
          ))}
        </ChatTranscript>
      )}
      <div className="chat-dock">
        <MessageDraft
          key={String(initialContext)}
          initialContext={initialContext}
          sampleFile={sampleFile}
          assistant={assistant}
          jump={away && <ChatJump label="Jump to latest message" onClick={follow} />}
          formMarker={formMarker}
          stop={activeId === undefined ? undefined : stop}
          send={send}
        />
      </div>
    </section>
  );
}

export function NotebookStudy({
  panel = true,
  fullPage = false,
  sampleFile,
}: {
  panel?: boolean;
  fullPage?: boolean;
  sampleFile?: string;
}): ReactElement {
  const [applied, setApplied] = useState<number | null>(null);
  return (
    <div
      className="chat-workspace"
      data-full-page={fullPage || undefined}
      data-placement={panel ? 'panel' : 'page'}
    >
      <div className="chat-workspace-columns">
        <article className="chat-page-excerpt" hidden={!panel} aria-label="Open notebook page">
          <div className="chat-location">
            <BookOpenTextIcon /> Release notes
          </div>
          <Title as="h3" size="heading-l">
            {section}
          </Title>
          <Text>Use this checklist for the final review before publishing a release.</Text>
          <Title as="h4" size="body-m">
            Before rollout
          </Title>
          <ul className="chat-checklist">
            <li>Confirm the release owner and the rollback window.</li>
            <li>Verify the build and attach the release notes.</li>
          </ul>
          <Title as="h4" size="body-m">
            Support
          </Title>
          <p className="chat-target-line" data-applied={applied !== null}>
            {applied !== null && <CheckIcon aria-label="Updated" />}
            {applied !== null ? newLine : oldLine}
          </p>
        </article>
        <ConversationStudy
          pageHeading={fullPage}
          sampleFile={sampleFile}
          applied={applied}
          onEdit={setApplied}
        />
      </div>
    </div>
  );
}

export function FullPageChat({ standalone = false }: { standalone?: boolean }): ReactElement {
  return <NotebookStudy panel={false} fullPage={standalone} />;
}
