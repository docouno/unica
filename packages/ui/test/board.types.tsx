import { createRef } from 'react';
import { Board, BoardColumn, BoardCard } from '../src/index.js';
import type { BoardMove } from '../src/dnd.js';

const ref = createRef<HTMLDivElement>();
<Board ref={ref} aria-labelledby="label">
  <BoardColumn columnId="one" title="Queue" marker={<span>?</span>}>
    <BoardCard
      title="One"
      context={undefined}
      cardId={undefined}
      onOpen={(event) => event.currentTarget.focus()}
    />
  </BoardColumn>
</Board>;
// @ts-expect-error a scrollable group needs a name
<Board />;
// @ts-expect-error availability of the keyboard scroll stop belongs to Board
<Board aria-label="Queue" tabIndex={0} />;
// @ts-expect-error a marker replaces the status dot
<BoardColumn title="Queue" columnId="one" status="info" marker="!" />;
// @ts-expect-error the article cannot own the title action
<BoardCard title="One" onClick={() => {}} />;
// @ts-expect-error card content goes in named slots
<BoardCard title="One">extra</BoardCard>;
const sorted: BoardMove = { cardId: 'a', columnId: 'review' };
const ordered: BoardMove = { ...sorted, beforeId: null };
// @ts-expect-error manual anchors are stable IDs, never indexes
const invalid: BoardMove = { ...ordered, beforeId: 1 };
void invalid;
