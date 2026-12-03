import type { Constraint, PropSchema } from '../../workbench/types.js';
import {
  disabled,
  loading,
  readOnly,
  required,
  size,
  status,
  toggle,
  variant,
  width,
} from '../control-props.js';

export const editablePickerControls = {
  size,
  variant,
  status,
  width,
  disabled,
  readOnly,
  required,
  clearable: toggle('Interaction', 'Offer an explicit action to clear the field.', true),
  loading: {
    ...loading,
    description:
      'Show search progress and suspend option activation while the editor remains available.',
  },
  minimumQueryLength: {
    kind: 'number',
    group: 'Interaction',
    default: 0,
    examples: [0, 2],
    description: 'Minimum trimmed query length for results.',
  },
  searchError: {
    kind: 'string',
    group: 'Interaction',
    default: '',
    description: 'Display an inline search error while keeping the current field value.',
  },
} satisfies PropSchema;

export const editablePickerConstraints: readonly Constraint[] = [
  {
    kind: 'ignored',
    when: { disabled: true },
    affects: ['loading', 'searchError', 'minimumQueryLength', 'clearable', 'status'],
    reason: 'Disabled fields suppress search, clearing, and field feedback.',
  },
  {
    kind: 'ignored',
    when: { readOnly: true },
    affects: ['loading', 'searchError', 'minimumQueryLength', 'clearable'],
    reason: 'Read-only fields keep their text available for copying.',
  },
  {
    kind: 'precedence',
    when: { loading: true },
    affects: ['searchError'],
    reason: 'Search progress is shown while a request is pending.',
  },
];
