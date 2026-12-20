import { Avatar, Badge, Board, BoardCard, BoardColumn } from '@docouno/unica';

export function TeamBoard({ subject = {} }) {
  return (
    <Board {...subject} aria-label="Requests by team">
      <BoardColumn columnId="web" title="Web" marker={<Avatar size="2xs" fallback="WE" alt="" />}>
        <BoardCard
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
        />
        <BoardCard title="Update delivery estimates" />
      </BoardColumn>
      <BoardColumn
        columnId="design"
        title="Design"
        marker={<Avatar size="2xs" fallback="DE" alt="" />}
      >
        <BoardCard title="Print layout for receipts" context="Checkout" />
      </BoardColumn>
      <BoardColumn columnId="unassigned" title="Unassigned" empty="All requests have an owner" />
    </Board>
  );
}
