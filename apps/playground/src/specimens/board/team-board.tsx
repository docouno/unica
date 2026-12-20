import { Avatar, Badge } from '@docouno/unica';
import { Board, BoardCard } from '../../prototypes/board/board.proto.js';

export function TeamBoard({ subject = {} }) {
  return (
    <Board
      subject={subject}
      label="Requests by team"
      columns={[
        {
          id: 'web',
          title: 'Web',
          marker: <Avatar size="2xs" fallback="WE" alt="" />,
          cards: [
            <BoardCard
              key="checkout"
              title="Keep the cart after sign-in"
              footer={
                <>
                  <Badge size="s" status="info">
                    Checkout
                  </Badge>
                  <Badge size="s" status="warning">
                    Needs estimate
                  </Badge>
                </>
              }
            />,
            <BoardCard key="delivery" title="Update delivery estimates" />,
          ],
        },
        {
          id: 'design',
          title: 'Design',
          marker: <Avatar size="2xs" fallback="DE" alt="" />,
          cards: [<BoardCard key="print" title="Print layout for receipts" context="Checkout" />],
        },
        {
          id: 'unassigned',
          title: 'Unassigned',
          cards: [],
          empty: 'All requests have an owner',
        },
      ]}
    />
  );
}
