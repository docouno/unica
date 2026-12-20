import { createRef, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Board, BoardCard, BoardColumn } from '../src/index.js';
import { useBoardDrag } from '../src/dnd.js';
import { readColumns } from '../src/dnd/columns.js';

afterEach(cleanup);

it('names groups, counts fragments and leaves empty states and passive cards out of Tab', () => {
  const board = createRef<HTMLDivElement>();
  const column = createRef<HTMLElement>();
  const card = createRef<HTMLElement>();
  const jsx = (
    <Board
      ref={board}
      aria-label="Queue"
      data-test="root"
      {...({ role: 'list', tabIndex: 4 } as object)}
    >
      <BoardColumn ref={column} columnId="first" title="Todo" headingLevel={2} status="info">
        <>
          <BoardCard
            ref={card}
            title="One"
            context={0}
            footer={
              <>
                Due <b>Monday</b>
              </>
            }
          />
          {false}
          <BoardCard title="Two" />
        </>
        {null}
      </BoardColumn>
      <BoardColumn columnId="end" title="Done" empty="No items">
        <>
          {false}
          {''}
        </>
      </BoardColumn>
    </Board>
  );
  const { container } = render(jsx);
  expect(board.current).toBe(screen.getByRole('group', { name: 'Queue' }));
  expect(board.current?.tabIndex).toBe(-1);
  expect(board.current?.dataset.test).toBe('root');
  expect(column.current).toBe(screen.getByRole('region', { name: 'Todo 2' }));
  expect(screen.getByRole('heading', { level: 2 }).tabIndex).toBe(-1);
  expect(screen.getByRole('region', { name: 'Done 0' }).textContent).toContain('No items');
  expect(card.current?.textContent).toBe('0OneDue Monday');
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(container.querySelector('button,[tabindex="0"],[data-unica-board-order]')).toBeNull();
  expect(renderToString(jsx)).toContain('No items');
});
it('omits empty optional slots and preserves numeric zero', () => {
  const { container } = render(
    <Board aria-label="Queue">
      <BoardColumn columnId="one" title="Todo">
        <BoardCard title="First" context={0n} footer={0n} actions={0} />
        <BoardCard title="Second" context=" " footer={[null, false]} actions={<>{false}</>} />
      </BoardColumn>
      <BoardColumn columnId="two" title="Done" empty={0n} />
      <BoardColumn columnId="three" title="Later" empty={[]} />
    </Board>,
  );
  for (const name of ['context', 'footer', 'card-actions', 'empty']) {
    const slots = container.querySelectorAll('.unica-board-' + name);
    expect(slots).toHaveLength(1);
    expect(slots[0]?.textContent).toBe('0');
  }
});
it('keeps the opener, action and owning form independent', () => {
  const open = vi.fn(),
    act = vi.fn(),
    submit = vi.fn();
  const { container } = render(
    <form onSubmit={submit}>
      <fieldset>
        <Board aria-label="Team">
          <BoardColumn title="Team" columnId="one">
            <BoardCard
              title={<span>Open</span>}
              onOpen={open}
              actions={
                <button type="button" onClick={act}>
                  More
                </button>
              }
            />
          </BoardColumn>
        </Board>
      </fieldset>
    </form>,
  );
  const form = container.querySelector('form')!;
  const opener = screen.getByRole('button', { name: 'Open' });
  const more = screen.getByRole('button', { name: 'More' });
  more.click();
  expect(open).not.toHaveBeenCalled();
  opener.click();
  form.reset();
  container.querySelector('fieldset')!.disabled = true;
  opener.click();
  fireEvent.click(screen.getByText('Open'));
  more.click();
  expect(open).toHaveBeenCalledTimes(1);
  expect(act).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
  expect([...new FormData(form)]).toEqual([]);
});
it('refuses partial or ambiguous placement and scopes keys to the board', () => {
  const { rerender } = render(
    <Board aria-label="A">
      <BoardColumn columnId="x" title="X">
        <BoardCard title="One" cardId="1" />
        <BoardCard title="Two" />
      </BoardColumn>
    </Board>,
  );
  const port = screen.getByRole('group');
  expect(readColumns(port, true)).toBeNull();
  expect(readColumns(port, false)?.[0]?.cards).toHaveLength(2);
  for (const id of ['1', ' ', '']) {
    rerender(
      <Board aria-label="A">
        <BoardColumn columnId="x" title="X">
          <BoardCard title="One" cardId="1" />
          <BoardCard title="Two" cardId={id} />
        </BoardColumn>
      </Board>,
    );
    expect(readColumns(port, true)).toBeNull();
  }
  rerender(
    <Board aria-label="A">
      <BoardColumn columnId="x" title="X" />
      <BoardColumn columnId="x" title="Y" />
    </Board>,
  );
  expect(readColumns(port, false)).toBeNull();
});
it('detaches the optional adapter across ref cleanup, disabled and unmount', () => {
  const move = vi.fn();
  function Example({ disabled = false }: { disabled?: boolean }) {
    const ref = useBoardDrag({ onMove: move, disabled });
    return (
      <Board aria-label="Tasks" ref={ref}>
        <BoardColumn columnId="x" title="X">
          <BoardCard title="One" cardId="a" />
        </BoardColumn>
      </Board>
    );
  }
  const { rerender, unmount } = render(
    <StrictMode>
      <Example />
    </StrictMode>,
  );
  const board = screen.getByRole('group');
  expect(board.dataset.unicaBoardOrder).toBe('sorted');
  fireEvent.click(screen.getByRole('article'));
  expect(move).not.toHaveBeenCalled();
  rerender(
    <StrictMode>
      <Example disabled />
    </StrictMode>,
  );
  expect(board.dataset.unicaBoardOrder).toBeUndefined();
  rerender(
    <StrictMode>
      <Example />
    </StrictMode>,
  );
  unmount();
  expect(board.dataset.unicaBoardOrder).toBeUndefined();
});
