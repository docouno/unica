import { withOverlaySurface } from '../shared/with-overlay-surface.js';
import { ChipCounts } from './chip-count.js';

export const chipCountCase = {
  id: 'counts',
  title: 'Quiet counts on Chip and ChipGroup',
  kind: 'behavior',
  mode: 'live',
  controls: { larger: { kind: 'boolean', label: 'Increase counts', default: true } },
  reset: true,
  caption:
    'Compare 9 → 10, 999 → 1,000, zero and no count. Submit and reset the native form with a standalone Chip and both ChipGroup selection models.',
  render: withOverlaySurface(ChipCounts, 'border-box'),
} as const;
