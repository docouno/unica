import { Text } from '@docouno/unica';
import { useState } from 'react';
import {
  Timeline,
  TimelineAction,
  TimelineItem,
} from '../../prototypes/timeline/timeline.proto.js';

const versions = [
  { version: 'Version 6', change: 'Added a delivery estimate' },
  { version: 'Version 5', change: 'Updated the shipping address' },
  { version: 'Version 4', change: 'Confirmed the order' },
];

export function CompareVersions({ subject = {} } = {}) {
  const [selected, setSelected] = useState(['Version 5']);
  return (
    <Timeline {...subject} aria-label="Compare versions" style={{ inlineSize: 'min(100%, 20rem)' }}>
      {versions.map(({ version, change }) => {
        const pressed = selected.includes(version);
        return (
          <TimelineItem
            key={version}
            title={
              <TimelineAction
                aria-pressed={pressed}
                onClick={() =>
                  setSelected(
                    pressed ? selected.filter((item) => item !== version) : [...selected, version],
                  )
                }
              >
                <span>{version}</span>
                <Text as="span" size="body-xs" color="secondary">
                  {change}
                </Text>
              </TimelineAction>
            }
          />
        );
      })}
    </Timeline>
  );
}
