import './metadata-fields.css';
import { Select, Text } from '@docouno/unica';
import { useState } from 'react';
import { InlineField, PropertyRow } from '@docouno/unica';
import type { PreviewProps } from '../../workbench/types.js';

const visibility = [
  { value: 'workspace', label: 'Workspace' },
  { value: 'private', label: 'Private' },
];

export function MetadataFields({ ctx, long = false }: PreviewProps & { long?: boolean }) {
  const [title, setTitle] = useState('Field research');
  const sourceLabel = long ? 'Archive and source reference' : 'Source';
  const [source, setSource] = useState(
    long ? 'Europeanregionalarchivesandinterviews' : 'Interviews',
  );
  const [alias, setAlias] = useState('');
  const reject = ctx.story?.controls.rejectEdit === true;

  function commit(label: string, value: string, accept: (next: string) => void) {
    ctx.action(`Change ${label}`)(value);
    if (!reject) {
      accept(value);
    }
  }

  return (
    <div className="compact-properties">
      <PropertyRow layout="compact" label="Title">
        {({ id, labelId }) => (
          <InlineField
            id={id}
            label="Title"
            aria-labelledby={labelId}
            value={title}
            onCommit={(value) => commit('title', value, setTitle)}
          />
        )}
      </PropertyRow>
      <PropertyRow
        layout="compact"
        label={sourceLabel}
        {...(long ? { description: 'Used in collection exports.' } : {})}
      >
        {({ id, labelId, descriptionId }) => (
          <InlineField
            id={id}
            label={sourceLabel}
            aria-labelledby={labelId}
            aria-describedby={descriptionId}
            value={source}
            onCommit={(value) => commit('source reference', value, setSource)}
          />
        )}
      </PropertyRow>
      <PropertyRow layout="compact" label="Alias">
        {({ id, labelId }) => (
          <InlineField
            id={id}
            label="Alias"
            aria-labelledby={labelId}
            value={alias}
            placeholder="Add alias"
            onCommit={(value) => commit('alias', value, setAlias)}
          />
        )}
      </PropertyRow>
      <PropertyRow layout="compact" label="Visibility">
        {({ id, labelId }) => (
          <Select
            id={id}
            aria-labelledby={labelId}
            variant="ghost"
            size="s"
            width="auto"
            options={visibility}
            defaultValue="workspace"
          />
        )}
      </PropertyRow>
      <PropertyRow layout="compact" label="Revision">
        {({ id }) => (
          <InlineField id={id} label="Revision" value="R-024" readOnly onCommit={() => {}} />
        )}
      </PropertyRow>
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
      <MetadataFields ctx={ctx} long />
    </div>
  );
}
