import { useState } from 'react';
import {
  VirtualList,
  ListItemContent,
  ListItemTitle,
  ListItemDescription,
  VisuallyHidden,
} from '@docouno/unica';
import { useListDrag } from '@docouno/unica/dnd';
import '@docouno/unica/styles.css';

const chapters = [
  { title: 'Getting started', summary: 'Set up the workspace and create a first draft.' },
  { title: 'Layout and spacing' },
  { title: 'Color and contrast' },
  { title: 'Interaction patterns', summary: 'Keyboard shortcuts, pointer input and touch.' },
  { title: 'Navigation' },
  { title: 'Forms and validation' },
  { title: 'Writing labels and messages' },
  { title: 'Dense tables', summary: 'Keep headers visible while scanning long records.' },
  { title: 'Icons and illustrations' },
  { title: 'Progress and feedback' },
  { title: 'Working with dates' },
  { title: 'Preparing a release' },
];
const records = Array.from({ length: 10000 }, (_, i) => {
  const { title = 'Untitled', summary } = chapters[i % chapters.length] ?? {};
  const edition = Math.floor(i / chapters.length) + 1;
  return {
    id: String(i),
    label: edition === 1 ? title : title + ' · ' + edition,
    summary,
  };
});
const keyFor = (record: (typeof records)[number]) => record.id;

export function ReadingQueue() {
  const [items, setItems] = useState(records);
  const [message, setMessage] = useState('');
  const drag = useListDrag({
    items,
    onMove({ id, beforeId }) {
      const record = items.find((item) => item.id === id);
      if (!record) {
        return;
      }
      const rest = items.filter((item) => item !== record);
      const index =
        beforeId === null ? rest.length : rest.findIndex((item) => item.id === beforeId);
      rest.splice(index, 0, record);
      setItems(rest);
      setMessage(record.label + ' moved to position ' + (index + 1));
    },
  });
  return (
    <>
      <VirtualList
        aria-label="Reading queue"
        size="m"
        drag={drag}
        items={items}
        getKey={keyFor}
        renderItem={(record) => (
          <ListItemContent>
            <ListItemTitle>{record.label}</ListItemTitle>
            {record.summary && <ListItemDescription>{record.summary}</ListItemDescription>}
          </ListItemContent>
        )}
      />
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </>
  );
}
