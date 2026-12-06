import { createRef } from 'react';
import { NavItem, NavList, TreeItem, TreeView } from '../src/index.js';
import type {
  NavItemProps,
  NavListProps,
  NavListSelectionTone,
  TreeItemProps,
  TreeViewMessages,
  TreeViewProps,
  TreeViewSelectionTone,
} from '../src/server.js';

const navSelectionTone: NavListSelectionTone = 'accent';
const treeSelectionTone: TreeViewSelectionTone = 'neutral';

const route: NavItemProps = {
  value: 'route',
  label: 'Route',
  href: '#route',
  target: '_self',
  rel: 'bookmark',
  ref: createRef<HTMLLIElement>(),
};
const nav: NavListProps = {
  label: 'Routes',
  value: null,
  selectionTone: navSelectionTone,
  ref: createRef<HTMLElement>(),
  defaultValue: undefined,
};
<NavList {...nav}>
  <NavItem value="section" label="Section" defaultOpen>
    <NavItem {...route} />
  </NavItem>
</NavList>;
<NavList aria-labelledby="heading" onActivate={(key: string) => key} />;

const branch: TreeItemProps = {
  value: 'root',
  label: 'Root',
  branch: true,
  ref: createRef<HTMLDivElement>(),
};
const messages: TreeViewMessages = { emptyBranch: 'No entries', emptyTree: 'No folders' };
const tree: TreeViewProps = {
  label: 'Files',
  messages,
  value: null,
  selectionTone: treeSelectionTone,
  truncate: true,
  expandedValues: [],
  ref: createRef<HTMLDivElement>(),
};
<TreeView {...tree} formatCount={(count: number) => String(count)}>
  <TreeItem {...branch} />
</TreeView>;
<TreeView label={<button type="button">Scope</button>} aria-label="Scope files" truncate={false}>
  <TreeItem {...branch} />
</TreeView>;
<TreeView aria-label="Aria-named tree">
  <TreeItem {...branch} />
</TreeView>;
<TreeView aria-labelledby="tree-heading">
  <TreeItem {...branch} />
</TreeView>;

// @ts-expect-error A navigation landmark needs an accessible name.
<NavList />;
// @ts-expect-error A tree widget needs a string label, aria-label, or aria-labelledby.
<TreeView />;
// @ts-expect-error A non-string ReactNode label requires an explicit aria-label or aria-labelledby.
<TreeView label={<button type="button">Scope</button>} />;
// @ts-expect-error A disclosure and a native destination cannot share one row.
<NavItem value="t" label="Tools" href="#t">
  <NavItem {...route} />
</NavItem>;
// @ts-expect-error Document tree navigation does not own real URLs.
<TreeItem {...branch} href="#root" />;
// @ts-expect-error ARIA selection is derived from the TreeView value.
({ ...branch, 'aria-selected': true }) satisfies TreeItemProps;
// @ts-expect-error A row is a stable string key.
<TreeItem value={42} label="Numbers" />;
// @ts-expect-error Expansion accepts an array of keys.
<TreeView label="Files" expandedValues="root" />;
// @ts-expect-error The public NavItem ref targets the list item.
<NavItem {...route} ref={createRef<HTMLAnchorElement>()} />;
// @ts-expect-error selectionTone only accepts neutral or accent.
<NavList label="Routes" selectionTone="danger" />;
// @ts-expect-error selectionTone only accepts neutral or accent.
<TreeView label="Files" selectionTone="danger" />;
