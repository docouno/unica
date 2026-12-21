import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { useState } from 'react';
import { AllocationBar, type AllocationItem } from '@docouno/unica/viz';

const items: AllocationItem[] = [
  { id: 'media', label: 'Media', value: 72, series: 2 },
  { id: 'files', label: 'Documents', value: 18, series: 4 },
];

export function Storage() {
  const [selected, select] = useState<string[]>([]);
  const visible = items.filter((item) => !selected.length || selected.includes(item.id));
  return (
    <>
      <AllocationBar
        label="Storage"
        items={items}
        max={200}
        unit="GB"
        selectionMode="multiple"
        value={selected}
        onValueChange={select}
      />
      <p>{visible.map((item) => item.label).join(', ')}</p>
    </>
  );
}
