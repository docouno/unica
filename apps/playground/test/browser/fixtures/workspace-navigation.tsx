import { NavItem, NavList, TooltipProvider, TreeItem, TreeView } from '@docouno/unica';
import type { ReactElement } from 'react';
import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

interface Options {
  readonly expanded: readonly string[];
  readonly disabled: boolean;
  readonly refuse: boolean;
  readonly empty: boolean;
  readonly omitLeaf: boolean;
  readonly moveLeaf: boolean;
  readonly omitFolder: boolean;
  readonly reverse: boolean;
  readonly twins: boolean;
  readonly navOpen: boolean;
  readonly navDisabled: boolean;
}

declare global {
  interface Window {
    readonly workspaceNavigationProbe?: (patch: Partial<Options>) => void;
  }
}

export default function WorkspaceNavigationFixture(): ReactElement {
  const [options, setOptions] = useState<Options>({
    expanded: ['folder', 'archive'],
    disabled: true,
    refuse: false,
    empty: false,
    omitLeaf: false,
    moveLeaf: false,
    omitFolder: false,
    reverse: false,
    twins: false,
    navOpen: true,
    navDisabled: false,
  });
  const [value, setValue] = useState('start');
  const [events, setEvents] = useState<string[]>([]);
  useLayoutEffect(() => {
    Object.defineProperty(window, 'workspaceNavigationProbe', {
      configurable: true,
      value: (patch: Partial<Options>) =>
        flushSync(() => setOptions((previous) => ({ ...previous, ...patch }))),
    });
    return () => {
      Reflect.deleteProperty(window, 'workspaceNavigationProbe');
    };
  }, []);
  const record = (event: string): void => setEvents((previous) => [...previous, event]);
  const start = <TreeItem key="start" value="start" label="Start" />;
  const leaf = !options.omitLeaf && <TreeItem value="file" label="File" />;
  const folder = options.omitFolder ? null : (
    <TreeItem key="folder" value="folder" label="Folder" disabled={options.disabled}>
      <TreeItem value="archive" label="Archive">
        {!options.moveLeaf && leaf}
        <TreeItem value="locked" label="Locked" disabled />
      </TreeItem>
      {options.moveLeaf && leaf}
    </TreeItem>
  );
  const end = <TreeItem key="end" value="end" label="End" />;
  const twinLabel =
    'Reference materials and verification records for the complete delivery process';
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        record('submit');
      }}
      onClick={(event) => {
        if ((event.target as Element).closest('#blocked-link')) {
          event.preventDefault();
        }
      }}
    >
      <button type="button">Before tree</button>
      <TooltipProvider delay={0}>
        <div style={{ inlineSize: options.twins ? 160 : undefined }}>
          <TreeView
            label="Files"
            value={value}
            onValueChange={(key) => {
              record('select ' + key);
              if (!options.refuse) {
                setValue(key);
              }
            }}
            onActivate={(key) => record('activate ' + key)}
            expandedValues={options.expanded}
            onExpandedValuesChange={(expanded) => {
              record('expand ' + expanded.join(','));
              if (!options.refuse) {
                setOptions((previous) => ({ ...previous, expanded }));
              }
            }}
            emptyContent="Nothing in this collection"
          >
            {!options.empty &&
              (options.twins ? (
                <>
                  <TreeItem id="first-reference" value="ref-1" label={twinLabel} />
                  <TreeItem id="second-reference" value="ref-2" label={twinLabel} />
                </>
              ) : options.reverse ? (
                [end, folder, start]
              ) : (
                [start, folder, end]
              ))}
          </TreeView>
        </div>
      </TooltipProvider>
      <button type="button">After tree</button>
      <NavList
        label="Workspace"
        defaultValue="inbox"
        onValueChange={(key) => record('route ' + key)}
        onActivate={(key) => record('local ' + key)}
      >
        <NavItem
          value="group"
          label="Regions"
          open={options.navOpen}
          disabled={options.navDisabled}
          onOpenChange={(open) => {
            record('disclosure ' + open);
            if (!options.refuse) {
              setOptions((previous) => ({ ...previous, navOpen: open }));
            }
          }}
        >
          <NavItem value="primary" label="Primary" defaultOpen>
            <NavItem value="inbox" label="Inbox" />
            <NavItem id="blocked-link" value="blocked" label="Canceled" href="#blocked" />
          </NavItem>
        </NavItem>
        <NavItem value="management" label="Management" disabled />
        <NavItem value="bookmark" label="Bookmark" href="#bookmark" />
        <NavItem
          value="elsewhere"
          label="Other window"
          href="#elsewhere"
          target="navigation-target"
        />
      </NavList>
      <button type="button">Outside</button>
      <iframe title="Link destination" name="navigation-target" style={{ display: 'none' }} />
      <output data-testid="events">{events.join('|')}</output>
    </form>
  );
}
