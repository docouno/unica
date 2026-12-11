import { Select, Text } from '@docouno/unica';
import { useState } from 'react';
import { InlineFieldPreview } from '../../prototypes/inline-field/inline-field.proto.js';
import { CompactPropertyRowPreview } from '../../prototypes/property-row/property-row.proto.js';
import type { PreviewProps } from '../../workbench/types.js';

const visibility = [
  { value: 'workspace', label: 'Workspace' },
  { value: 'private', label: 'Private' },
];

export function MetadataFields({ ctx }: PreviewProps) {
  const [title, setTitle] = useState('Field research');
  const [source, setSource] = useState('Europeanregionalarchivesandinterviews');
  const [alias, setAlias] = useState('');
  const reject = ctx.story?.controls.rejectEdit === true;

  function commit(label: string, value: string, accept: (next: string) => void) {
    ctx.action(`Change ${label}`)(value);
    if (!reject) {
      accept(value);
    }
  }

  return (
    <div className="compact-properties-preview">
      <CompactPropertyRowPreview label="Title">
        {({ id, labelId }) => (
          <InlineFieldPreview
            id={id}
            label="Title"
            labelledBy={labelId}
            value={title}
            onCommit={(value) => commit('title', value, setTitle)}
          />
        )}
      </CompactPropertyRowPreview>
      <CompactPropertyRowPreview
        label="Archive and source reference"
        description="Used in collection exports."
      >
        {({ id, labelId, descriptionId }) => (
          <InlineFieldPreview
            id={id}
            label="Archive and source reference"
            labelledBy={labelId}
            describedBy={descriptionId}
            value={source}
            onCommit={(value) => commit('source reference', value, setSource)}
          />
        )}
      </CompactPropertyRowPreview>
      <CompactPropertyRowPreview label="Short name">
        {({ id, labelId }) => (
          <InlineFieldPreview
            id={id}
            label="Short name"
            labelledBy={labelId}
            value={alias}
            placeholder="Add short name"
            onCommit={(value) => commit('short name', value, setAlias)}
          />
        )}
      </CompactPropertyRowPreview>
      <CompactPropertyRowPreview label="Visibility">
        {({ id, labelId }) => (
          <Select
            id={id}
            aria-labelledby={labelId}
            variant="ghost"
            size="s"
            width="full"
            options={visibility}
            defaultValue="workspace"
          />
        )}
      </CompactPropertyRowPreview>
      <CompactPropertyRowPreview label="Revision">
        {({ id }) => (
          <InlineFieldPreview id={id} label="Revision" value="R-024" readOnly onCommit={() => {}} />
        )}
      </CompactPropertyRowPreview>
    </div>
  );
}

export function PropertiesStudy({ ctx }: PreviewProps) {
  return (
    <div
      data-surface={ctx.surface}
      className={ctx.surface === 'overlay' ? 'unica-overlay-surface' : undefined}
      style={{
        position: 'relative',
        paddingBlock: 12,
        inlineSize: Number(ctx.story?.controls.width ?? 300),
        maxInlineSize: '100%',
        marginInline: 'auto',
      }}
    >
      <Text as="p" weight="semibold" size="body-s" style={{ marginInline: 12, marginBlockEnd: 8 }}>
        Document properties
      </Text>
      <MetadataFields ctx={ctx} />
    </div>
  );
}
