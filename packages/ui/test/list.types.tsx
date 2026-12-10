import { createRef } from 'react';
import {
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemMeta,
  ListItemTitle,
} from '../src/index.js';
import type {
  ListItemContentProps,
  ListItemMetaProps,
  ListProps,
  ListSize,
} from '../src/server.js';

const size: ListSize = 's';
const ordered: ListProps = {
  as: 'ol',
  reversed: true,
  start: 17,
  ref: createRef<HTMLOListElement>(),
  style: { '--list-marker-gutter': '12ch', marginBlockStart: 2 },
};
const command: ListItemContentProps = {
  as: 'button',
  ref: createRef<HTMLButtonElement>(),
  onClick: (event) => {
    event.currentTarget.disabled = true;
  },
};

const metaProps: ListItemMetaProps = { ref: createRef<HTMLSpanElement>(), children: '2h ago' };

<List {...ordered} size={size}>
  <ListItem value={2} ref={createRef<HTMLLIElement>()} title="Native tooltip">
    <ListItemContent {...command} disclosure>
      <ListItemMedia ref={createRef<HTMLSpanElement>()}>M</ListItemMedia>
      <ListItemTitle ref={createRef<HTMLSpanElement>()}>Archive</ListItemTitle>
      <ListItemDescription ref={createRef<HTMLSpanElement>()}>Expired</ListItemDescription>
      <ListItemMeta {...metaProps} />
    </ListItemContent>
    <ListItemActions ref={createRef<HTMLDivElement>()}>Queued</ListItemActions>
  </ListItem>
</List>;
<List style={{ '--list-marker-gutter': '12ch' }} ref={createRef<HTMLUListElement>()} />;
<ListItemContent ref={createRef<HTMLDivElement>()}>Static</ListItemContent>;
<ListItemContent
  as="a"
  href="/runbook"
  aria-current="location"
  disclosure={false}
  ref={createRef<HTMLAnchorElement>()}
/>;
<ListItemContent asChild disabled disclosure={undefined} ref={createRef<HTMLAnchorElement>()}>
  <a href="/runbook">Runbook</a>
</ListItemContent>;

// @ts-expect-error List owns the decimal marker.
<List as="ol" type="I" />;
// @ts-expect-error Unordered lists have no start ordinal.
<List start={12} />;
// @ts-expect-error Unordered lists have no reversed counter.
<List as="ul" reversed />;
// @ts-expect-error An ordered list needs its native ref.
<List as="ol" ref={createRef<HTMLUListElement>()} />;
// @ts-expect-error Native links require an address.
<ListItemContent as="a">Runbook</ListItemContent>;
// @ts-expect-error The slotted child supplies the address.
<ListItemContent asChild href="/outer" children={<a href="/inner">Runbook</a>} />;
// @ts-expect-error Commands need an onClick action.
<ListItemContent as="button">Runbook</ListItemContent>;
// @ts-expect-error Commands cannot become form submitters.
<ListItemContent as="button" type="submit" onClick={() => undefined} />;
// @ts-expect-error aria-current belongs to links.
<ListItemContent as="button" aria-current="page" onClick={() => undefined} />;
// @ts-expect-error Static content cannot be disabled.
<ListItemContent disabled />;
// @ts-expect-error Static content has no disclosure caret.
<ListItemContent disclosure />;
// @ts-expect-error A command ref must accept a native button.
<ListItemContent as="button" ref={createRef<HTMLAnchorElement>()} onClick={() => undefined} />;
// @ts-expect-error Row selection is not part of List.
<ListItem selected />;
// @ts-expect-error Prototype state pins are not part of List.
<ListItem preview="hover" />;
