import { useState } from 'react';
import {
  AppShell,
  AppShellHeader,
  AppShellStage,
  AppShellTopRail,
  Box,
  DocumentTabs,
  Text,
} from '@docouno/unica';
import '@docouno/unica/styles.css';

const documents = [
  {
    value: 'brief',
    label: 'Project brief',
    pinned: true,
    text: 'Study how editors return to a shared workspace after a handoff.',
  },
  {
    value: 'guide',
    label: 'Interview guide',
    text: 'Ask the participant to find their last change and share it with a reviewer.',
  },
  {
    value: 'findings',
    label: 'Research findings',
    text: 'Readers look for a short account of recent changes before choosing their next document.',
  },
];

export function DocumentReader({ shellProps = {} } = {}) {
  const [value, select] = useState('guide');
  const current = documents.find((item) => item.value === value);
  return (
    <AppShell
      {...shellProps}
      topRail={
        <AppShellTopRail>
          <DocumentTabs items={documents} value={value} onValueChange={select} />
        </AppShellTopRail>
      }
    >
      <AppShellStage
        canvasAs="section"
        canvasLabel="Research document"
        header={<AppShellHeader>{current?.label}</AppShellHeader>}
      >
        <Box padding={16}>
          <Text>{current?.text}</Text>
        </Box>
      </AppShellStage>
    </AppShell>
  );
}
