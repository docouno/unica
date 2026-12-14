import { useId } from 'react';
import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellPane,
  AppShellStage,
  DatePicker,
  Flex,
  Input,
  PropertyRow,
  Stack,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  Text,
} from '@docouno/unica';
import '@docouno/unica/styles.css';

const pane = { display: 'flex', flex: 1, minBlockSize: 0 };
const files = [
  'Sketches',
  'Color studies',
  'Typography',
  'Cover art',
  'Spine',
  'Endpapers',
  'Proofs',
  'Print layout',
];

export function Publication({ shellProps = {} } = {}) {
  const title = useId();
  const review = useId();
  return (
    <AppShell {...shellProps} scrollMode="contained" style={{ blockSize: 'min(480px, 100dvh)' }}>
      <AppShellStage
        canvasAs="section"
        header={<AppShellHeader>Field guide</AppShellHeader>}
        defaultInspectorWidth={320}
        inspector={
          <>
            <Tabs size="s" defaultValue="details" style={pane}>
              <AppShellAside
                floatingHeader
                title={
                  <TabsList flush aria-label="Publication">
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="notes">Notes</TabsTrigger>
                  </TabsList>
                }
              >
                <TabsPanel value="details">
                  <Stack gap={12}>
                    <PropertyRow label="Edition" controlId={title}>
                      <Input
                        id={title}
                        width="auto"
                        variant="ghost"
                        size="s"
                        defaultValue="First"
                      />
                    </PropertyRow>
                    <Flex
                      align="center"
                      justify="space-between"
                      gap={8}
                      wrap="wrap"
                      style={{ minBlockSize: 36 }}
                    >
                      <Text as="label" htmlFor={review} size="body-xs" weight="semibold">
                        Review
                      </Text>
                      <DatePicker
                        id={review}
                        width="auto"
                        variant="ghost"
                        size="s"
                        defaultValue="2026-03-04"
                        clearable
                      />
                    </Flex>
                    {['Dunes', 'Estuaries', 'Forests', 'Lakes', 'Meadows', 'Valleys'].map(
                      (name, index) => (
                        <PropertyRow key={name} label={'Chapter ' + (index + 1)}>
                          {name}
                        </PropertyRow>
                      ),
                    )}
                  </Stack>
                </TabsPanel>
                <TabsPanel value="notes">Review the illustration credits.</TabsPanel>
              </AppShellAside>
            </Tabs>
            <Tabs
              size="s"
              defaultValue="files"
              style={{ ...pane, borderBlockStart: '1px solid var(--border-subtle)' }}
            >
              <AppShellPane
                aria-label="Resources"
                floatingHeader
                title={
                  <TabsList flush aria-label="Resources">
                    <TabsTrigger value="files" count={files.length}>
                      Files
                    </TabsTrigger>
                    <TabsTrigger value="credits">Credits</TabsTrigger>
                  </TabsList>
                }
              >
                <TabsPanel value="files">
                  <Stack gap={16}>
                    {files.map((file) => (
                      <Text key={file} size="body-s">
                        {file}
                      </Text>
                    ))}
                  </Stack>
                </TabsPanel>
                <TabsPanel value="credits">Field research team</TabsPanel>
              </AppShellPane>
            </Tabs>
          </>
        }
      >
        <div style={{ padding: 'var(--space-16)' }}>
          Open the inspector to review the edition and its files.
        </div>
      </AppShellStage>
    </AppShell>
  );
}
