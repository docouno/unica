import { useState } from 'react';
import { Board, BoardColumn, BoardCard } from '@docouno/unica';
import { useBoardDrag, type BoardMove } from '@docouno/unica/dnd';

export default function BoardFixture() {
  const [manual, setManual] = useState(true);
  const [moves, record] = useState<BoardMove[]>([]);
  const [opened, open] = useState(0);
  const ref = useBoardDrag({
    order: manual ? 'manual' : 'sorted',
    onMove: (move) => record((old) => [...old, move]),
  });
  return (
    <form>
      <button type="button" onClick={() => setManual((value) => !value)}>
        Change order
      </button>
      <fieldset style={{ minInlineSize: 0 }}>
        <Board ref={ref} aria-label="Queue">
          <BoardColumn columnId="one" title="Ready" empty="Empty" />
          <BoardColumn columnId="two" title="Working">
            <BoardCard
              cardId="a"
              title="Open record"
              onOpen={() => open((value) => value + 1)}
              actions={
                <button type="button" name="tool">
                  Inspect
                </button>
              }
              footer={<span id="unique">Details</span>}
            />
            <BoardCard
              cardId="b"
              title={<a href="#details">Second</a>}
              context="Context"
              footer="Extra"
            />
          </BoardColumn>
          <BoardColumn columnId="three" title="Review">
            <BoardCard cardId="c" title="Last" />
          </BoardColumn>
          <BoardColumn columnId="four" title="Done" dropDisabledReason="Locked" />
        </Board>
      </fieldset>
      <input name="outside" defaultValue="only" />
      <output data-testid="requests">{JSON.stringify(moves)}</output>
      <output data-testid="opened">{opened}</output>
    </form>
  );
}
