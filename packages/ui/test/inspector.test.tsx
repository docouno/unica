import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  ActiveFilterBar,
  Chip,
  ChipGroup,
  FacetList,
  FacetItem,
  FilterSection,
  InlineField,
  PropertyRow,
  SplitPane,
  StatTile,
  Tag,
} from '../src/index.js';

afterEach(cleanup);

it('names independent facet buttons and keeps counts out of names and form data', () => {
  const change = vi.fn();
  const view = render(
    <form>
      <FilterSection title="Format" onClear={change}>
        <FacetList>
          <FacetItem count={0} pressed onClick={change}>
            Notes
          </FacetItem>
          <FacetItem disabled pressed={false} onClick={change}>
            Hidden
          </FacetItem>
        </FacetList>
        <Chip count={0} name="pin" value="yes" defaultChecked>
          Pin
        </Chip>
        <ChipGroup
          label="Topics"
          name="topic"
          items={[{ value: 'a', label: 'Alpha', count: '1,000' }]}
          defaultValue="a"
        />
        <StatTile label="Published" value={0} total={0} />
      </FilterSection>
    </form>,
  );
  const notes = view.getByRole('button', { name: 'Notes', pressed: true, description: '0' });
  expect(view.getByRole('checkbox', { name: 'Pin', description: '0' })).toBeTruthy();
  expect(view.getByRole('radio', { name: 'Alpha', description: '1,000' })).toBeTruthy();
  expect(view.getByRole('definition').textContent).toBe('0 / 0');
  fireEvent.click(view.getByRole('button', { name: 'Hidden' }));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(notes);
  expect(change).toHaveBeenCalledTimes(1);
  expect(notes.getAttribute('aria-pressed')).toBe('true');
  expect([...new FormData(view.container.querySelector('form')!).entries()]).toEqual([
    ['pin', 'yes'],
    ['topic', 'a'],
  ]);
});

it('moves focus after accepted keyboard removals and leaves unrelated focus alone', () => {
  const emptyFocusRef = createRef<HTMLButtonElement>();
  const draw = (items: readonly string[]) => (
    <>
      <button ref={emptyFocusRef}>Search</button>
      <ActiveFilterBar
        items={items.map((id) => ({ id, label: id, removeLabel: 'Remove ' + id }))}
        emptyFocusRef={emptyFocusRef}
        onClear={() => {}}
        onRemove={() => {}}
      />
      <button>Elsewhere</button>
    </>
  );
  const view = render(draw(['A']));
  const button = view.getByRole('button', { name: 'Remove A' });
  button.focus();
  fireEvent.click(button, { detail: 0 });
  view.rerender(draw(['A']));
  expect(document.activeElement).toBe(button);
  view.rerender(draw([]));
  expect(document.activeElement).toBe(emptyFocusRef.current);
  view.rerender(draw(['B']));
  const clear = view.getByRole('button', { name: 'Clear all' });
  clear.focus();
  fireEvent.click(clear, { detail: 0 });
  const next = view.getByText('Elsewhere');
  next.focus();
  view.rerender(draw([]));
  expect(document.activeElement).toBe(next);
});

it('keeps linked tags navigable independently of the remove action', () => {
  const remove = vi.fn();
  const view = render(
    <>
      <Tag href="#one">One</Tag>
      <Tag asChild textValue="Two" disabled onRemove={remove} removeLabel="Remove Two">
        <a href="#two">Two</a>
      </Tag>
      <Tag href="#three" onRemove={remove} removeLabel="Remove Three">
        Three
      </Tag>
    </>,
  );
  expect(view.getAllByRole('link')).toHaveLength(3);
  expect(view.getAllByRole('button')).toHaveLength(2);
  expect(view.getByRole('link', { name: 'Two' }).getAttribute('href')).toBe('#two');
  fireEvent.click(view.getByRole('button', { name: 'Remove Two' }));
  expect(remove).not.toHaveBeenCalled();
  const action = view.getByRole('button', { name: 'Remove Three' });
  expect(action.closest('a')).toBeNull();
  fireEvent.click(action);
  expect(remove).toHaveBeenCalledTimes(1);
});

it('commits only accepted text and keeps a separate draft through composition, reset and Escape', async () => {
  const commit = vi.fn();
  const view = render(
    <form>
      <PropertyRow label="Owner" layout="compact" description="A team">
        {({ id, labelId, descriptionId }) => (
          <InlineField
            id={id}
            aria-labelledby={labelId}
            aria-describedby={descriptionId}
            label="Owner"
            name="owner"
            defaultValue="Lee"
            onCommit={commit}
          />
        )}
      </PropertyRow>
      <InlineField label="Hidden" name="disabled" disabled defaultValue="x" />
      <InlineField name="fixed" label="Fixed" readOnly defaultValue="Read" />
    </form>,
  );
  const form = view.container.querySelector('form')!;
  const value = () => [...new FormData(form).entries()];
  const open = () => {
    fireEvent.click(view.getByRole('button', { name: /Owner/ }));
    return view.getByRole('textbox', { name: 'Owner', description: 'A team' });
  };
  let input = open();
  fireEvent.change(input, { target: { value: ' Sam ' } });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(commit).not.toHaveBeenCalled();
  expect(value()).toEqual([
    ['owner', 'Lee'],
    ['fixed', 'Read'],
  ]);
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(commit).toHaveBeenCalledExactlyOnceWith(' Sam ');
  expect(value()[0]).toEqual(['owner', ' Sam ']);
  input = open();
  fireEvent.change(input, { target: { value: 'draft' } });
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(document.activeElement).toBe(view.getByRole('button', { name: 'Owner Sam' }));
  input = open();
  fireEvent.change(input, { target: { value: 'another' } });
  await act(async () => {
    form.reset();
    expect(value()[0]).toEqual(['owner', 'Lee']);
    await Promise.resolve();
  });
  expect(value()[0]).toEqual(['owner', 'Lee']);
  expect(view.queryByRole('textbox')).toBeNull();
  expect(commit).toHaveBeenCalledTimes(1);
});

it('respects refusal and discards a draft when the owner replaces its value', () => {
  const commit = vi.fn();
  const draw = (value: string) => <InlineField label="Title" value={value} onCommit={commit} />;
  const view = render(draw('First'));
  fireEvent.click(view.getByRole('button'));
  fireEvent.change(view.getByRole('textbox'), { target: { value: '' } });
  fireEvent.blur(view.getByRole('textbox'));
  expect(commit).toHaveBeenCalledExactlyOnceWith('');
  expect(view.getByRole('button').textContent).toBe('First');
  fireEvent.click(view.getByRole('button'));
  fireEvent.change(view.getByRole('textbox'), { target: { value: 'old' } });
  view.rerender(draw('Second'));
  expect(document.activeElement).toBe(view.getByRole('button', { name: 'Title Second' }));
  expect(commit).toHaveBeenCalledTimes(1);
});

it('renders a named, bounded separator on the server and respects rejected keyboard changes', () => {
  const end = vi.fn();
  const resize = vi.fn(() => null);
  const split = (
    <SplitPane
      axis="vertical"
      first="A"
      firstLabel="Details"
      second="B"
      secondLabel="History"
      firstMin={80}
      secondMin={50}
      defaultSize={200}
      size={180}
      onResize={resize}
      onResizeEnd={end}
    />
  );
  expect(renderToString(split)).toContain('aria-valuenow="180"');
  const view = render(split);
  const separator = view.getByRole('separator', { name: 'Resize Details' });
  expect(separator.getAttribute('aria-orientation')).toBe('horizontal');
  expect(separator.getAttribute('aria-controls')).toBe(
    view.getByRole('region', { name: 'Details' }).id,
  );
  fireEvent.keyDown(separator, { key: 'ArrowRight' });
  expect(resize).not.toHaveBeenCalled();
  fireEvent.keyDown(separator, { key: 'ArrowUp', shiftKey: true });
  expect(resize).toHaveBeenCalledWith(132, expect.objectContaining({ source: 'keyboard' }));
  expect(end).not.toHaveBeenCalled();
});

it('finishes accepted snaps, while a locked controlled size cannot emit a change', () => {
  const end = vi.fn();
  const pane = {
    first: 'A',
    second: 'B',
    firstLabel: 'Details',
    secondLabel: 'History',
    firstMin: 80,
    secondMin: 50,
    defaultSize: 200,
    size: 200,
    onResizeEnd: end,
  };
  const view = render(<SplitPane {...pane} />);
  const handle = view.getByRole('separator');
  expect(handle.getAttribute('aria-disabled')).toBe('true');
  fireEvent.keyDown(handle, { key: 'ArrowLeft' });
  expect(end).not.toHaveBeenCalled();
  view.rerender(<SplitPane {...pane} onResize={() => 200} />);
  fireEvent.keyDown(handle, { key: 'ArrowLeft' });
  expect(end).toHaveBeenCalledExactlyOnceWith(200, expect.objectContaining({ source: 'keyboard' }));
});

it('guards delayed clear requests against repeats and respects a later pointer blur', () => {
  const clear = vi.fn();
  const target = createRef<HTMLButtonElement>();
  const draw = (active: boolean) => (
    <>
      <button ref={target}>Filter</button>
      <FilterSection title="Format" onClear={active ? clear : undefined}>
        Filters
      </FilterSection>
      <ActiveFilterBar
        onRemove={clear}
        onClear={clear}
        items={active ? [{ id: 'one', label: 'One', removeLabel: 'Remove' }] : []}
        emptyFocusRef={target}
      />
    </>
  );
  const view = render(draw(true));
  const section = view.getByRole('button', { name: 'Clear Format filters' });
  const bar = view.getByRole('button', { name: 'Clear all' });
  for (const button of [section, bar]) {
    expect(fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false);
  }
  section.focus();
  fireEvent.click(section, { detail: 0 });
  section.blur();
  view.rerender(draw(false));
  expect(document.activeElement).toBe(document.body);
  view.rerender(draw(true));
  const mounted = view.getByRole('button', { name: 'Clear all' });
  mounted.focus();
  fireEvent.click(mounted, { detail: 1 });
  fireEvent.keyDown(mounted, { key: 'Shift' });
  view.rerender(draw(false));
  expect(document.activeElement).toBe(document.body);
});

it('keeps the latest controlled value in synchronous reset data', async () => {
  const draw = (value: string) => (
    <form>
      <InlineField label="Title" name="title" value={value} />
    </form>
  );
  const view = render(draw('First'));
  view.rerender(draw('Second'));
  const form = view.container.querySelector('form')!;
  await act(async () => {
    form.reset();
    expect(new FormData(form).get('title')).toBe('Second');
    await Promise.resolve();
  });
});

it('observes reset and keyboard clear in the same closed tree as their controls', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const shadow = host.attachShadow({ mode: 'closed' });
  const container = shadow.appendChild(document.createElement('div'));
  const commit = vi.fn();
  const target = createRef<HTMLButtonElement>();
  const draw = (active: boolean) => (
    <>
      <form>
        <InlineField name="title" label="Title" defaultValue="Original" onCommit={commit} />
        <button type="reset">Reset</button>
      </form>
      <button ref={target}>Search</button>
      <ActiveFilterBar
        items={active ? [{ id: 'one', label: 'One', removeLabel: 'Remove' }] : []}
        onClear={() => {}}
        onRemove={() => {}}
        emptyFocusRef={target}
      />
    </>
  );
  const view = render(draw(true), { container, baseElement: container });
  try {
    fireEvent.click(view.getByRole('button', { name: 'Title Original' }));
    const field = view.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'Draft' } });
    const reset = view.getByRole('button', { name: 'Reset' });
    fireEvent.pointerDown(reset, { button: 0, pointerId: 1 });
    act(() => reset.focus());
    fireEvent.pointerUp(reset, { button: 0, pointerId: 1 });
    await act(async () => {
      fireEvent.click(reset);
      await Promise.resolve();
    });
    expect(commit).not.toHaveBeenCalled();
    const clear = view.getByRole('button', { name: 'Clear all' });
    clear.focus();
    fireEvent.click(clear, { detail: 0 });
    view.rerender(draw(false));
    expect(shadow.activeElement).toBe(target.current);
  } finally {
    view.unmount();
    host.remove();
  }
});

it('tracks raw proposals through a snap and finishes on the original axis and range', () => {
  const resize = vi.fn((next: number) => (next === 196 ? 200 : next));
  const end = vi.fn();
  const endVertical = vi.fn();
  const draw = (axis: 'vertical' | 'horizontal', firstMax?: number) => (
    <SplitPane
      axis={axis}
      first="A"
      firstLabel="Details"
      second="B"
      secondLabel="History"
      firstMin={100}
      firstMax={firstMax}
      secondMin={50}
      defaultSize={200}
      size={200}
      onResize={resize}
      onResizeEnd={axis === 'horizontal' ? end : endVertical}
    />
  );
  const view = render(draw('horizontal'));
  const box = view.container.firstElementChild!;
  Object.defineProperty(box, 'offsetWidth', { value: 500 });
  vi.spyOn(box, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 500, 500));
  const handle = view.getByRole('separator');
  fireEvent.pointerDown(handle, { button: 0, pointerId: 9, clientX: 200, clientY: 30 });
  for (const clientX of [196, 196, 200, 199]) {
    fireEvent.pointerMove(handle, { pointerId: 9, clientX, clientY: 30 });
  }
  expect(resize.mock.calls.map(([value]) => value)).toEqual([196, 200, 199]);
  view.rerender(draw('vertical'));
  fireEvent.pointerMove(handle, { pointerId: 9, clientX: 199, clientY: 31 });
  fireEvent.pointerUp(handle, { pointerId: 9 });
  expect(end).toHaveBeenCalledExactlyOnceWith(199, expect.objectContaining({ source: 'pointer' }));
  expect(endVertical).not.toHaveBeenCalled();
  expect(resize).toHaveBeenCalledTimes(3);

  view.rerender(draw('horizontal'));
  fireEvent.pointerDown(handle, { button: 0, pointerId: 10, clientX: 200, clientY: 30 });
  fireEvent.pointerMove(handle, { pointerId: 10, clientX: 180, clientY: 30 });
  view.rerender(draw('horizontal', 150));
  fireEvent.pointerMove(handle, { pointerId: 10, clientX: 180, clientY: 31 });
  fireEvent.pointerUp(handle, { pointerId: 10 });
  expect(resize).toHaveBeenCalledTimes(4);
  expect(end).toHaveBeenCalledTimes(2);
  expect(end).toHaveBeenLastCalledWith(180, { source: 'pointer', min: 100, max: 200 });
});
