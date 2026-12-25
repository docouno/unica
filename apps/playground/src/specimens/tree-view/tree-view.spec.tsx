import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { Library } from './library.js';
import LibrarySource from './library.tsx?raw';
import { Card, Text, TreeItem, TreeView } from '@docouno/unica';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { defineComponent } from '../../workbench/types.js';
import type { PreviewProps } from '../../workbench/types.js';
import { toggle } from '../control-props.js';
import '../shared/workspace-studies.css';

function DocumentTree({
  ctx,
  truncate = false,
  onActivate,
}: PreviewProps & {
  readonly truncate?: boolean;
  readonly onActivate?: (value: string) => void;
}): ReactElement {
  return (
    <TreeView
      {...ctx.subject}
      label="Project files"
      defaultValue="brief"
      defaultExpandedValues={['research']}
      truncate={truncate}
      onActivate={onActivate}
    >
      <TreeItem value="research" label="Research">
        <TreeItem value="brief" label="Interview brief" />
        <TreeItem value="notes" label="Interview notes and participant consent" />
      </TreeItem>
      <TreeItem value="analysis" label="Analysis" branch />
      <TreeItem value="archive" label="Archive" branch disabled />
    </TreeView>
  );
}

function TreeWithPreview({ ctx }: PreviewProps): ReactElement {
  const [file, open] = useState('brief');
  return (
    <div className="workspace-study-column">
      <DocumentTree
        ctx={ctx}
        onActivate={(value) => {
          if (value === 'brief' || value === 'notes') {
            open(value);
          }
        }}
      />
      <Card size="s">
        <Text weight="semibold">{file === 'notes' ? 'Interview notes' : 'Interview brief'}</Text>
        <Text as="p" size="body-s" color="secondary">
          {file === 'notes'
            ? 'Notes from the first six interviews.'
            : 'Questions and consent for the first round.'}
        </Text>
      </Card>
    </div>
  );
}

export default defineComponent({
  id: 'tree-view',
  title: 'TreeView',
  category: 'Workspace',
  status: 'UI',
  componentName: 'TreeView',
  summary: 'A keyboard-navigable hierarchy of folders and files.',
  props: {
    truncate: toggle('Labels', 'Keep long labels on one line.'),
  },
  render: ({ ctx, values }) => (
    <div className="workspace-study-column">
      <DocumentTree ctx={ctx} truncate={values.truncate} />
    </div>
  ),
  code: ({
    truncate,
  }) => `<TreeView label="Project files" defaultExpandedValues={['research']}${truncate ? ' truncate' : ''}>
  <TreeItem value="research" label="Research">
    <TreeItem value="brief" label="Interview brief" />
    <TreeItem value="notes" label="Interview notes and participant consent" />
  </TreeItem>
  <TreeItem value="analysis" label="Analysis" branch />
</TreeView>`,
  cases: [
    {
      id: 'branches',
      title: 'Open, empty and unavailable branches',
      kind: 'behavior',
      mode: 'live',
      caption: 'Tab into the tree. Use the arrow keys to reach and expand Research or Analysis.',
      render: ({ ctx }) => (
        <div className="workspace-study-column">
          <DocumentTree ctx={ctx} />
        </div>
      ),
    },
  ],
  compositions: [
    {
      id: 'window',
      title: 'A library with 10,000 interviews',
      mode: 'live',
      reset: true,
      caption:
        'Drag a row into a folder, or hold it on touch. With the keyboard, press Control + Space, choose a position with the arrows and press Enter. Escape cancels.',
      code: LibrarySource.replace(/interface Entry [^}]+}\s*/, '')
        .replace('files: Entry[]', 'files')
        .replace('Map<string | null, Entry[]>', 'Map')
        .replace('rows(parent: string | null): React.ReactNode', 'rows(parent)'),
      render: withOverlaySurface(
        ({ ctx }) => (
          <div {...ctx.subject} style={{ width: '100%', minWidth: 0 }}>
            <Library />
          </div>
        ),
        'border-box',
      ),
    },
    {
      id: 'file-preview',
      title: 'Tree with a file preview',
      mode: 'live',
      caption: 'Press Enter on a file or click its label to show its preview.',
      render: TreeWithPreview,
      code: `import { useState } from 'react';
import { Card, Stack, Text, TreeView, TreeItem } from '@docouno/unica';

export function TreeWithPreview() {
  const [file, setFile] = useState('brief');
  return (
    <Stack gap={12}>
      <TreeView label="Project files" defaultExpandedValues={['research']} onActivate={(value) => {
        if (value !== 'research') setFile(value);
      }}>
        <TreeItem value="research" label="Research">
          <TreeItem value="brief" label="Interview brief" />
          <TreeItem value="notes" label="Interview notes" />
        </TreeItem>
      </TreeView>
      <Card><Text>{file === 'notes' ? 'Interview notes' : 'Interview brief'}</Text></Card>
    </Stack>
  );
}`,
    },
  ],
});
