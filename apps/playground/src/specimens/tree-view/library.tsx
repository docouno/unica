import { useMemo, useState } from 'react';
import { TreeItem, TreeView, VisuallyHidden, Button } from '@docouno/unica';
import { useTreeDrag } from '@docouno/unica/dnd';
import '@docouno/unica/styles.css';

interface Entry {
  id: string;
  parent: string | null;
  label: string;
  folder?: boolean;
}

const files: Entry[] = [
  { id: 'brief', parent: null, label: 'Project brief' },
  { id: 'drafts', parent: null, label: 'Drafts', folder: true },
  { id: 'report', parent: 'drafts', label: 'Field report' },
  { id: 'research', parent: null, label: 'Research archive', folder: true },
  ...Array.from({ length: 10000 }, (_, i) => ({
    id: String(i),
    parent: 'research',
    label: 'Interview ' + (i + 1),
  })),
];

export function Library() {
  const [items, setItems] = useState(files);
  const [current, select] = useState('brief');
  const [message, setMessage] = useState('');
  const drag = useTreeDrag({
    order: 'manual',
    onMove({ id, parentId, beforeId }) {
      const item = items.find((entry) => entry.id === id);
      if (!item) {
        return;
      }
      const rest = items.filter((entry) => entry !== item);
      const index =
        beforeId === undefined || beforeId === null
          ? rest.length
          : rest.findIndex((entry) => entry.id === beforeId);
      const position = rest.slice(0, index).filter((entry) => entry.parent === parentId).length + 1;
      rest.splice(index, 0, { ...item, parent: parentId });
      setItems(rest);
      setMessage(
        item.label +
          ' moved to ' +
          (items.find((entry) => entry.id === parentId)?.label ?? 'the root') +
          ', position ' +
          position,
      );
    },
  });
  const children = useMemo(() => {
    const groups = new Map<string | null, Entry[]>();
    for (const item of items) {
      const group = groups.get(item.parent) ?? [];
      group.push(item);
      groups.set(item.parent, group);
    }
    function rows(parent: string | null): React.ReactNode {
      return groups.get(parent)?.map((item) => (
        <TreeItem
          key={item.id}
          value={item.id}
          label={item.label}
          branch={item.folder}
          count={item.folder ? (groups.get(item.id)?.length ?? 0) : undefined}
        >
          {item.folder && rows(item.id)}
        </TreeItem>
      ));
    }
    return rows(null);
  }, [items]);
  return (
    <>
      <TreeView
        label="Documents"
        actions={
          <Button
            variant="ghost"
            size="s"
            onClick={() => select(current === '9999' ? 'brief' : '9999')}
          >
            {current === '9999' ? 'Project brief' : 'Latest interview'}
          </Button>
        }
        value={current}
        onValueChange={select}
        defaultExpandedValues={['research']}
        virtualized
        drag={drag}
      >
        {children}
      </TreeView>
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </>
  );
}
