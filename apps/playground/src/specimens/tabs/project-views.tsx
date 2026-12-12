import {
  Badge,
  Card,
  Flex,
  Stack,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  Text,
} from '@docouno/unica';
import '@docouno/unica/styles.css';

const items = [
  { title: 'Choose cover art', section: 'Design', owner: 'Studio' },
  { title: 'Review map labels', section: 'Production', owner: 'Editors' },
];

export function ProjectViews({ tabsProps = {} } = {}) {
  return (
    <Tabs {...tabsProps} defaultValue="cards" size="s" style={{ inlineSize: 'min(100%, 22rem)' }}>
      <Stack gap={8}>
        <TabsList aria-label="Project view">
          <TabsTrigger value="cards">Cards</TabsTrigger>
          <TabsTrigger value="list">List</TabsTrigger>
        </TabsList>
        <TabsPanel value="cards">
          <Stack
            gap={8}
            style={{
              padding: 'var(--space-8)',
              background: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--surface-l-radius)',
            }}
          >
            <Flex align="center" gap={8} style={{ padding: 'var(--space-4)' }}>
              <span
                aria-hidden="true"
                style={{
                  inlineSize: 8,
                  blockSize: 8,
                  background: 'var(--status-info-signal)',
                  borderRadius: 'var(--radius-full)',
                }}
              />
              <Text weight="semibold" size="body-s">
                In review ({items.length})
              </Text>
            </Flex>
            {items.map(({ title, section, owner }) => (
              <Card
                key={title}
                size="s"
                style={{
                  borderRadius: 'max(0px, calc(var(--surface-l-radius) - var(--space-8) - 1px))',
                }}
              >
                <Stack gap={8}>
                  <Text size="body-s" weight="semibold">
                    {title}
                  </Text>
                  <Flex gap={8} align="center" wrap="wrap">
                    <Badge size="s">{section}</Badge>
                    <Text color="secondary" size="caption-l">
                      Field guide
                    </Text>
                  </Flex>
                  <Text size="caption-l">{owner}</Text>
                </Stack>
              </Card>
            ))}
          </Stack>
        </TabsPanel>
        <TabsPanel value="list">
          <Stack gap={8}>
            {items.map(({ title, owner }) => (
              <Text key={title} size="body-s">
                {title} · {owner}
              </Text>
            ))}
          </Stack>
        </TabsPanel>
      </Stack>
    </Tabs>
  );
}
