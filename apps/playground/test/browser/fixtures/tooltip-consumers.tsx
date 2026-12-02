import { AvatarGroup, DatePicker, FormField } from '@docouno/unica';
import type { ReactElement } from 'react';

export default function TooltipConsumerFixture(): ReactElement {
  return (
    <div style={{ maxInlineSize: 288, margin: '64px auto 0', display: 'grid', gap: 24 }}>
      <FormField label="Review date">
        <DatePicker
          today="2026-09-16"
          defaultValue="2026-09-14"
          unavailable={['2026-09-05', '2026-09-19']}
        />
      </FormField>
      <AvatarGroup
        label="Reviewers"
        members={[
          { id: 'design', name: 'Design reviewer' },
          { id: 'content', name: 'Content reviewer' },
        ]}
        showNames
      />
      <AvatarGroup
        label="Authors"
        members={[{ id: 'writer', name: 'Workspace writer' }]}
        showNames
      />
      <button type="button">Other action</button>
    </div>
  );
}
