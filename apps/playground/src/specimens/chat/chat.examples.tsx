import { Avatar, Button, IconButton, Spinner, Text, Title } from '@docouno/unica';
import {
  BookOpenIcon,
  BookOpenTextIcon,
  CaretDownIcon,
  CheckIcon,
  PencilSimpleLineIcon,
  ChatsCircleIcon,
  CopyIcon,
  ArrowClockwiseIcon,
  ListChecksIcon,
  MagnifyingGlassIcon,
  PaperclipIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { Fragment, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { MessageDraft, checklist as section } from './message-draft.js';
import type { DraftMessage, ReplyMode } from './message-draft.js';
import { completedRun, workMs, revealedText, useReviewPlayback } from './review-playback.js';
import type { ReviewRun } from './review-playback.js';
import { ChatMessage, ChatTranscript } from '../../prototypes/chat/chat.proto.js';

const oldLine = 'Email support once the release is live.';
const newLine = 'Post the release link in the support channel before rollout.';
type EditState = 'proposed' | 'applied' | 'dismissed';

function SupportSource(): ReactElement {
  return (
    <details className="chat-source">
      <summary>
        <BookOpenTextIcon />
        <span>
          Support handoff <small> · Decision log</small>
        </span>
        <CaretDownIcon />
      </summary>
      <blockquote dir="auto">
        “Post the release link in the support channel before rollout so the on-call team can review
        it.”
      </blockquote>
    </details>
  );
}

const supportAnswer =
  'The handoff moved to the support channel and now happens before rollout. The checklist still asks for an email afterward.';
const currentAnswer =
  'The support step now matches the handoff decision. The support channel receives the release link before rollout.';
const reviewSteps = [
  {
    at: 0,
    label: 'Reading the checklist',
    detail: 'Found the support step in Release checklist.',
    icon: BookOpenIcon,
  },
  {
    at: 1400,
    label: 'Checking the decision',
    detail: 'Opened the rollout decision in Support handoff.',
    icon: MagnifyingGlassIcon,
  },
  {
    at: 3100,
    label: 'Comparing instructions',
    detail: 'Compared the channel and the timing of the handoff.',
    icon: PencilSimpleLineIcon,
  },
];

function WorkSummary({ run }: { run: ReviewRun }): ReactElement {
  const listId = useId();
  const reading = run.status === 'working' && run.elapsed < workMs;
  const [disclosure, setDisclosure] = useState<{ reading: boolean; open: boolean } | null>(null);
  const expanded = disclosure?.reading === reading ? disclosure.open : reading;
  const steps = reviewSteps.filter((step) => step.at <= run.elapsed);
  const seconds = Math.round(
    (run.status === 'stopped' ? run.elapsed : Math.min(run.elapsed, workMs)) / 1000,
  );
  const current = steps.at(-1)!;
  const label =
    run.status === 'stopped'
      ? `Stopped after ${seconds}s`
      : reading
        ? current.label
        : `Worked for ${seconds}s`;
  return (
    <div className="chat-activity">
      <button
        type="button"
        className="chat-activity-toggle"
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setDisclosure({ reading, open: !expanded })}
      >
        {reading ? <Spinner size="s" /> : <ListChecksIcon aria-hidden="true" />}
        <span>{label}</span>
        {reading && <small>{seconds}s</small>}
        <CaretDownIcon aria-hidden="true" />
      </button>
      <ol hidden={!expanded} id={listId}>
        {steps.map(({ label: stepLabel, detail, icon: Glyph }, index) => (
          <li key={stepLabel}>
            <Glyph aria-hidden="true" />
            <div>
              <strong>{stepLabel}</strong>
              {run.elapsed >= (reviewSteps[index + 1]?.at ?? workMs) && <p>{detail}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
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
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const matches = run.matches;
  const answer = matches ? currentAnswer : supportAnswer;
  const showEdit = mode === 'Auto' && !matches && run.status === 'complete';
  const visible = revealedText(answer, run);
  return (
    <ChatMessage
      author="Workspace assistant"
      time={run === completedRun ? '10:24' : 'Now'}
      marker={
        <span className="chat-spark">
          <SparkleIcon weight="fill" />
        </span>
      }
    >
      <WorkSummary key={run.started} run={run} />
      {visible && (
        <p dir="auto" className="chat-answer-text">
          {visible}
        </p>
      )}
      {run.status === 'complete' && <SupportSource />}
      {showEdit && (
        <div className="chat-edit">
          <div className="chat-edit-heading">
            <PencilSimpleLineIcon />
            {section}
            <span> · Support</span>
          </div>
          <div className="chat-change">
            <span aria-hidden="true">−</span>
            <del>{oldLine}</del>
          </div>
          <div className="chat-change">
            <span aria-hidden="true">+</span>
            <ins>{newLine}</ins>
          </div>
          <div className="chat-edit-actions">
            {edit === 'proposed' ? (
              <>
                <Button
                  size="s"
                  tone="neutral"
                  variant="secondary"
                  onClick={() => onEdit('applied')}
                >
                  Apply edit
                </Button>
                <Button size="s" variant="ghost" onClick={() => onEdit('dismissed')}>
                  Dismiss
                </Button>
              </>
            ) : (
              <>
                <span role="status">{edit === 'applied' ? 'Edit applied' : 'Edit dismissed'}</span>
                <Button size="s" variant="ghost" onClick={() => onEdit('proposed')}>
                  Undo
                </Button>
              </>
            )}
          </div>
        </div>
      )}
      {!showEdit && mode === 'Auto' && edit === 'applied' && (
        <div className="chat-edit-actions">
          <span role="status">Edit applied</span>
          <Button size="s" variant="ghost" onClick={() => onEdit('proposed')}>
            Undo
          </Button>
        </div>
      )}
      {run.status !== 'working' && (
        <div className="chat-reply-actions">
          {visible && (
            <IconButton
              size="s"
              variant="ghost"
              aria-label="Copy response"
              title="Copy response"
              icon={copy === 'copied' ? CheckIcon : CopyIcon}
              onClick={() => {
                const text = [
                  visible,
                  run.status === 'complete' ? 'Source: Support handoff' : '',
                  showEdit ? newLine : '',
                ]
                  .filter(Boolean)
                  .join('\n\n');
                if (!navigator.clipboard) {
                  setCopy('failed');
                  return;
                }
                void navigator.clipboard.writeText(text).then(
                  () => setCopy('copied'),
                  () => setCopy('failed'),
                );
              }}
            />
          )}
          <IconButton
            size="s"
            variant="ghost"
            disabled={busy}
            icon={ArrowClockwiseIcon}
            aria-label="Retry response"
            title="Retry response"
            onClick={() => {
              setCopy('idle');
              retry();
            }}
          />
          <small role="status">
            {copy === 'copied' ? 'Copied' : copy === 'failed' ? 'Copy unavailable' : ''}
          </small>
        </div>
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
      <ChatMessage author="You" time="10:27" outgoing>
        Got it. I’ll update the handoff step.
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
  edit = 'proposed',
  onEdit,
}: {
  notebook?: boolean;
  initialContext?: boolean;
  sampleFile?: string | undefined;
  pageHeading?: boolean;
  standalone?: boolean;
  formMarker?: { readonly 'data-wb-form': '' };
  edit?: EditState;
  onEdit?: (state: EditState) => void;
}): ReactElement {
  const Heading = pageHeading ? 'h1' : 'h3';
  const [turns, setTurns] = useState<SentTurn[]>([]);
  const sequence = useRef(0);
  const transcript = useRef<HTMLOListElement>(null);
  const following = useRef(true);
  const { runs, activeId, start, stop } = useReviewPlayback();
  const assistant = notebook && Boolean(onEdit);
  useLayoutEffect(() => {
    if (following.current && (turns.length || runs[0]) && transcript.current) {
      transcript.current.scrollTop = transcript.current.scrollHeight;
    }
  }, [turns.length, runs]);
  function send(draft: DraftMessage): void {
    const id = ++sequence.current;
    following.current = true;
    setTurns((previous) => [...previous, { ...draft, id }]);
    if (assistant) {
      start(id, edit === 'applied');
    }
  }
  function reply(id: number, mode: ReplyMode): ReactElement | null {
    if (!onEdit) {
      return null;
    }
    return (
      <NotebookReply
        edit={edit}
        onEdit={onEdit}
        mode={mode}
        run={runs[id] ?? completedRun}
        busy={activeId !== undefined}
        retry={() => start(id, edit === 'applied')}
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
          onScroll={(event) => {
            const el = event.currentTarget;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
          }}
        >
          {!standalone &&
            (assistant ? (
              <>
                <ChatMessage author="You" time="10:24" outgoing>
                  Bring the support step in this checklist up to date with the handoff decision.
                </ChatMessage>
                {reply(0, 'Auto')}
              </>
            ) : (
              <TeamTurns />
            ))}
          {turns.map((turn) => (
            <Fragment key={turn.id}>
              <ChatMessage author="You" time="Now" outgoing>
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
  const [edit, setEdit] = useState<EditState>('proposed');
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
          <p className="chat-target-line" data-applied={edit === 'applied'}>
            {edit === 'applied' && <CheckIcon aria-label="Updated" />}
            {edit === 'applied' ? newLine : oldLine}
          </p>
        </article>
        <ConversationStudy
          pageHeading={fullPage}
          sampleFile={sampleFile}
          edit={edit}
          onEdit={setEdit}
        />
      </div>
    </div>
  );
}

export function FullPageChat({ standalone = false }: { standalone?: boolean }): ReactElement {
  return <NotebookStudy panel={false} fullPage={standalone} sampleFile="handoff-notes.md" />;
}
