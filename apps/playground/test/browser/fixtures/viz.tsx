import { useState, type ReactElement, type ReactNode } from 'react';
import { AllocationBar, CalendarHeatmap, Meter, type AllocationItem } from '@docouno/unica/viz';
import '@docouno/unica/viz.css';

const items: AllocationItem[] = [
  { id: 'a', label: 'Images', series: 1, value: 20, detail: '12 files' },
  { id: 'b', label: 'Video', series: 2, value: 0 },
  { id: 'c', label: 'Audio', series: 3, value: 60 },
  { id: 'd', label: 'Text', series: 4, value: 0.01 },
];
const days = Array.from({ length: 365 }, (_, index) => ({
  date: new Date(Date.UTC(2024, 0, index + 1)).toISOString().slice(0, 10),
  count: index % 9,
}));

// Toggle native availability without rerendering the visualizations.
function Availability({ children }: { children: ReactNode }) {
  const [disabled, setDisabled] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDisabled(!disabled)}>
        Toggle disabled
      </button>
      <fieldset disabled={disabled} style={{ minInlineSize: 0, margin: 0, padding: 0, border: 0 }}>
        {children}
      </fieldset>
    </>
  );
}

export default function Viz(): ReactElement {
  const [trim, setTrim] = useState(false);
  const [revision, setRevision] = useState(0);
  const [selected, select] = useState<string[]>([]);
  const [escaped, setEscaped] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [empty, setEmpty] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setEscaped(true);
        }
      }}
    >
      <Availability>
        <AllocationBar
          items={empty ? [] : trim ? items.slice(1) : items}
          label="Usage"
          max={100}
          selectionMode="multiple"
          value={selected}
          onValueChange={select}
        />
        <Meter label="Bandwidth" value={120} max={100} unit="GB" />
        <CalendarHeatmap
          label="Activity"
          defaultValue="2024-02-29"
          summary={<i>Activity summary</i>}
          formatMonth={(date) => date.slice(0, 7)}
          days={
            empty
              ? []
              : (trim ? days.slice(1) : days).map((day) => ({
                  ...day,
                  count: day.count + revision,
                }))
          }
        />
      </Availability>
      <button type="button" onClick={() => setTrim(true)}>
        Shorten
      </button>
      <button type="button" onClick={() => setRevision((n) => n + 1)}>
        Refresh
      </button>
      <button type="button" onClick={() => setEmpty(!empty)}>
        Toggle data
      </button>
      <output>
        {[selected.join(','), escaped ? 'escaped' : '', submitted ? 'submitted' : ''].join('|')}
      </output>
      <AllocationBar
        label="Summary"
        items={items}
        max={60}
        messages={{ overLimit: (n) => 'Token-Limit überschritten um ' + n }}
      />
    </form>
  );
}
