import { useId } from 'react';
import { Flex, Stack, Text, Title } from '@docouno/unica';
import '@docouno/unica/styles.css';
import { Tabs, TabsPanel, TabsList, TabsTrigger } from '@docouno/unica';

export function DocumentViews({ tabsProps = {} } = {}) {
  const titleId = useId();

  return (
    <Stack gap={8} style={{ inlineSize: 'min(100%, 24rem)' }}>
      <Title id={titleId} as="h3" size="heading-s">
        Release checklist
      </Title>
      <Tabs {...tabsProps} defaultValue="activity">
        <Stack gap={12}>
          <Flex align="center" justify="space-between" gap={8}>
            <TabsList aria-labelledby={titleId}>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
            </TabsList>
            <Text size="caption-l" color="secondary" style={{ whiteSpace: 'nowrap' }}>
              Revision 8
            </Text>
          </Flex>
          <TabsPanel value="activity">
            <Stack gap={4}>
              <Text size="body-s" weight="semibold">
                Rollback steps updated
              </Text>
              <Text size="body-s" color="secondary">
                Updated today
              </Text>
            </Stack>
          </TabsPanel>
          <TabsPanel value="details">
            <Stack gap={4}>
              <Text size="body-s" weight="semibold">
                Workspace access
              </Text>
              <Text size="body-s" color="secondary">
                <bdi>Members can view this document.</bdi>
              </Text>
            </Stack>
          </TabsPanel>
        </Stack>
      </Tabs>
    </Stack>
  );
}
