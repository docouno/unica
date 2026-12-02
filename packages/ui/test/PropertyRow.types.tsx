import { createRef } from 'react';
import { PropertyRow, SettingsRow, StickyActionBar } from '../src/index.js';
import type { PropertyRowProps, SettingsRowProps, StickyActionBarProps } from '../src/server.js';

const row: PropertyRowProps = { label: 'Owner', children: 'Editorial', descriptionId: undefined };
const setting: SettingsRowProps = {
  controlId: 'clock',
  label: 'Clock',
  children: <input id="clock" />,
};
const action: StickyActionBarProps = { state: 'saving', children: 'Saving', actions: undefined };
<PropertyRow {...row} ref={createRef<HTMLDivElement>()} />;
<SettingsRow {...setting} />;
<StickyActionBar {...action} aria-label="Changes" ref={createRef<HTMLDivElement>()} />;

// @ts-expect-error A property has a visible label.
<PropertyRow>Value</PropertyRow>;
// @ts-expect-error Editors own their validity and availability.
<SettingsRow {...setting} disabled />;
// @ts-expect-error The save lifecycle has four supported states.
<StickyActionBar state="success">Saved</StickyActionBar>;
