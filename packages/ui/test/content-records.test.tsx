import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  Checkbox,
  CodeBlock,
  CollapsibleRow,
  CopyButton,
  DisclosureList,
  HighlightText,
  List,
  ListRecord,
  StatusDot,
  Timeline,
  TimelineAction,
  TimelineItem,
  UnicaProvider,
} from '../src/index.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('writes the original listing with localized feedback and a separately named scroll owner', async () => {
  const source = '\t<source>\r\n\r\n    next\n';
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const ref = createRef<HTMLDivElement>();
  const { rerender } = render(
    <UnicaProvider
      messages={{
        codeBlock: { listing: 'Listing', copy: 'Copy original' },
        copyButton: { success: 'Done' },
      }}
    >
      <CodeBlock ref={ref} source={source} lineNumbers renderLine={(line) => <em>{line}</em>} />
    </UnicaProvider>,
  );
  const pre = screen.getByRole('region', { name: 'Listing' });
  expect(pre.dir).toBe('ltr');
  expect(pre.tabIndex).toBe(0);
  expect(pre.textContent).toBe(source.replaceAll('\r\n', '\n'));
  expect(ref.current?.querySelectorAll('em')).toHaveLength(4);
  fireEvent.click(screen.getByRole('button', { name: 'Copy original' }));
  await screen.findByText('Done');
  expect(writeText.mock.calls).toEqual([[source]]);
  rerender(<CodeBlock language="SQL" source="" copy={false} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('region', { name: 'SQL' }).textContent).toBe('');
  rerender(<CodeBlock language="  " source={'a\rb\r\nc'} />);
  expect(screen.getByRole('region', { name: 'Code listing' }).textContent).toBe('a\nb\nc');
});

it('ignores a stale clipboard receipt, blocks duplicate writes and retries even an empty value', async () => {
  let resolveFirst!: () => void;
  let rejectSecond!: (error: Error) => void;
  const writeText = vi
    .fn<(text: string) => Promise<void>>()
    .mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          rejectSecond = reject;
        }),
    )
    .mockResolvedValue(undefined);
  const ref = createRef<HTMLButtonElement>();
  const action = (text: string) => (
    <CopyButton text={text} ref={ref} compact label="Copy key" writeText={writeText} />
  );
  const { rerender } = render(action('old'));
  const button = screen.getByRole('button', { name: 'Copy key' });
  expect(ref.current).toBe(button);
  fireEvent.click(button);
  fireEvent.click(button);
  expect(screen.getByRole('status').textContent).toBe('Copying…');
  rerender(action(''));
  fireEvent.click(button);
  await act(async () => {
    rejectSecond(new Error('Denied'));
    await Promise.resolve();
    resolveFirst();
  });
  expect(screen.getByRole('status').textContent).toBe('Copy failed');
  fireEvent.click(button);
  await screen.findByText('Copied');
  expect(writeText.mock.calls).toEqual([['old'], [''], ['']]);
  rerender(
    <CopyButton
      text="new"
      writeText={() => {
        throw new Error('Unavailable');
      }}
    />,
  );
  const retry = screen.getByRole('button');
  for (let attempt = 0; attempt < 2; attempt++) {
    fireEvent.click(retry);
    expect(screen.getByRole('status').textContent).toBe('Copying…');
    await screen.findByText('Copy failed');
  }
});

it('matches only literal, non-overlapping source spans and preserves accessible text', () => {
  const text = '[A] aA <em> İa Straße ааа';
  const { container, rerender } = render(
    <HighlightText text={text} query={['[', 'a', 'аа', 'STRASSE', '']} />,
  );
  expect(container.textContent).toBe(text);
  expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
    '[',
    'A',
    'a',
    'A',
    'a',
    'a',
    'аа',
  ]);
  expect(container.querySelector('em')).toBeNull();
  rerender(<HighlightText text={text} query="" />);
  expect(container.textContent).toBe(text);
  expect(container.querySelector('mark')).toBeNull();
  expect(renderToString(<HighlightText text="<b>" query="<" />)).toContain('&lt;');
});

it('retains the supplied event order and exposes marker semantics only on request', () => {
  const inspect = vi.fn();
  const history = (events: string[]) => (
    <Timeline aria-label="Events">
      {events.map((event) => (
        <TimelineItem
          key={event}
          markerLabel={event === 'B' ? 'Failed' : undefined}
          title={<TimelineAction onClick={inspect}>{event}</TimelineAction>}
          time={<time>Today</time>}
        >
          <StatusDot active={false} />
          Details
        </TimelineItem>
      ))}
    </Timeline>
  );
  const { rerender } = render(history(['B', 'A', 'C']));
  expect(screen.getByRole('list').tagName).toBe('OL');
  expect(screen.getAllByRole('img')).toEqual([screen.getByRole('img', { name: 'Failed' })]);
  const action = screen.getByRole('button', { name: 'B' });
  expect(action.getAttribute('type')).toBe('button');
  fireEvent.click(action);
  expect(inspect).toHaveBeenCalledTimes(1);
  rerender(history(['A', 'B', 'C']));
  expect(
    screen.getAllByRole('listitem').map((item) => within(item).getByRole('button').textContent),
  ).toEqual(['A', 'B', 'C']);
  expect(screen.getByRole('button', { name: 'B' })).toBe(action);
  rerender(history([]));
  expect(screen.queryByRole('listitem')).toBeNull();
});

it('mounts lazy record details on first expansion and retains them on collapse', () => {
  render(
    <DisclosureList>
      <CollapsibleRow label="Inspection" lazyMount>
        <input aria-label="Draft" defaultValue="Initial" />
      </CollapsibleRow>
    </DisclosureList>,
  );
  const trigger = screen.getByRole('button', { name: 'Inspection' });
  expect(screen.queryByLabelText('Draft')).toBeNull();
  fireEvent.click(trigger);
  const draft = screen.getByRole('textbox');
  fireEvent.click(trigger);
  expect(screen.queryByRole('textbox')).toBeNull();
  fireEvent.click(trigger);
  expect(screen.getByRole('textbox')).toBe(draft);
});

it('separates selection, row actions, controlled disclosure and the retained form draft', () => {
  const proposed = vi.fn();
  const command = vi.fn();
  const ref = createRef<HTMLLIElement>();
  const draw = (open: boolean) => (
    <form aria-label="Review">
      <DisclosureList aria-label="Records" as="ol" alignActions>
        <CollapsibleRow
          ref={ref}
          label="Archive"
          meta="Tue"
          open={open}
          onOpenChange={proposed}
          selection={<Checkbox name="review" value="one" aria-label="Select archive" />}
          actions={
            <button type="button" onClick={command}>
              Pin
            </button>
          }
        >
          <input name="draft" defaultValue="initial" aria-label="Note" />
          <List framed>
            <ListRecord label="Preview" actions={<button type="button">Download</button>} />
          </List>
        </CollapsibleRow>
        <ListRecord href="#report" label="Report" />
      </DisclosureList>
    </form>
  );
  const { rerender } = render(draw(false));
  const form = screen.getByRole<HTMLFormElement>('form');
  const trigger = screen.getByRole('button', { name: 'Archive' });
  expect(ref.current?.parentElement?.tagName).toBe('OL');
  fireEvent.click(screen.getByRole('button', { name: 'Pin' }));
  fireEvent.click(screen.getByRole('checkbox'));
  expect(command).toHaveBeenCalledTimes(1);
  expect(proposed).not.toHaveBeenCalled();
  fireEvent.click(trigger);
  expect(proposed.mock.calls).toEqual([[true]]);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  rerender(draw(true));
  const column = '[data-unica-record-frame-align-actions]';
  expect(trigger.closest('.unica-record-frame-header')?.matches(column)).toBe(true);
  const download = screen.getByRole('button', { name: 'Download' });
  expect(download.closest('.unica-record-frame-header')?.matches(column)).toBe(false);
  const field = screen.getByRole('textbox');
  fireEvent.change(field, { target: { value: 'kept' } });
  rerender(draw(false));
  expect([...new FormData(form)]).toEqual([
    ['review', 'one'],
    ['draft', 'kept'],
  ]);
  act(() => form.reset());
  expect([...new FormData(form)]).toEqual([['draft', 'initial']]);
  expect(proposed).toHaveBeenCalledTimes(1);
  rerender(
    <List framed>
      <ListRecord label="Plain record" />
    </List>,
  );
  expect(screen.getByRole('listitem').textContent).toBe('Plain record');
});

it('keeps current-document links distinct from static records', () => {
  const { container } = render(
    <List framed>
      <ListRecord href="" current label="Current document" />
    </List>,
  );
  const link = container.querySelector('a');
  expect(link?.getAttribute('href')).toBe('');
  expect(link?.getAttribute('aria-current')).toBe('page');
  expect(link?.tabIndex).toBe(0);
});
