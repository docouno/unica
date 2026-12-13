import { useRef, useState, type ReactElement } from 'react';
import {
  ActiveFilterBar,
  Chip,
  FilterSection,
  FacetItem,
  FacetList,
  InlineField,
  SplitPane,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsPanel,
  Tag,
} from '@docouno/unica';

export default function InspectorFixture(): ReactElement {
  const first = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(true);
  const [commits, setCommits] = useState(0);
  const [ends, setEnds] = useState(0);
  const clear = () => setActive(false);
  return (
    <>
      <div style={{ inlineSize: 218, display: 'flex', blockSize: 40 }}>
        <Tabs size="s" defaultValue="in" style={{ minInlineSize: 0, flex: 1 }}>
          <TabsList aria-label="Connections" distribution="equal" flush>
            <TabsTrigger value="in" count={3}>
              Incoming
            </TabsTrigger>
            <TabsTrigger value="out" count={7}>
              Outgoing
            </TabsTrigger>
          </TabsList>
          <TabsPanel value="in" />
          <TabsPanel value="out" />
        </Tabs>
      </div>
      <form>
        <InlineField
          name="title"
          label="Title"
          defaultValue="Original"
          onCommit={() => setCommits((v) => v + 1)}
        />
        <button type="reset" id="reset-title" aria-label="Reset">
          Reset
        </button>
        <label htmlFor="reset-title">Discard changes</label>
        <output id="commits">{commits}</output>
      </form>
      <SplitPane
        id="columns"
        style={{ inlineSize: 420, blockSize: 140 }}
        first={<div style={{ blockSize: 460 }}>First</div>}
        second={<div style={{ blockSize: 460 }}>Last</div>}
        firstLabel="Details"
        secondLabel="History"
        firstMin={100}
        secondMin={100}
        defaultSize={200}
        onResizeEnd={() => setEnds((v) => v + 1)}
      />
      <output id="ends">{ends}</output>
      <FilterSection title="Format" onClear={active ? clear : undefined}>
        <FacetList>
          <FacetItem ref={first} pressed={active} onClick={() => setActive(!active)}>
            Notes
          </FacetItem>
        </FacetList>
      </FilterSection>
      <ActiveFilterBar
        items={active ? [{ id: 'one', label: 'Notes', removeLabel: 'Remove Notes' }] : []}
        onClear={clear}
        onRemove={clear}
        emptyFocusRef={first}
      />
      <FilterSection hidden title="Hidden filters">
        <button>Hidden action</button>
      </FilterSection>
      <Chip
        size="s"
        defaultChecked
        count="1,000"
        style={{ '--chip-max-width': '68px' }}
        disclosure={{ label: 'More formats', expanded: false, onExpandedChange: () => {} }}
      >
        Long format name
      </Chip>
      <Tag size="s" href="#columns" onRemove={clear} removeLabel="Remove tag">
        Assigned
      </Tag>
    </>
  );
}
