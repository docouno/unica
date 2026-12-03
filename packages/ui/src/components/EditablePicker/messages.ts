import type { EditablePickerMessages } from './types.js';

export const selectionMessages: EditablePickerMessages = {
  clear: 'Clear selection and search text',
  showOptions: 'Show options',
  hideOptions: 'Hide options',
  listLabel: 'Matching options',
  loading: 'Searching…',
  loadingHint: 'Keep typing to refine your search.',
  searchError: 'Couldn’t load results',
  retry: 'Retry',
  searchErrorHint: 'Your text is still here. Edit the query to search again.',
  typeToSearch: 'Type to search',
  minimumQuery: (length) =>
    `Enter at least ${length} ${length === 1 ? 'character' : 'characters'}.`,
  empty: 'No options available',
  noMatches: 'No matches',
  noMatchesHint: 'Try a different spelling or a shorter search.',
  unavailable: 'These results are unavailable',
  unavailableOption: 'Unavailable option',
  pendingSelection: 'Selection pending',
  chooseResult: 'Choose a result to confirm.',
  restore: 'Restore previous selection',
  resultCount: (count) => `${count} ${count === 1 ? 'result' : 'results'} available.`,
};

export const completionMessages: EditablePickerMessages = {
  ...selectionMessages,
  clear: 'Clear text',
  showOptions: 'Show suggestions',
  hideOptions: 'Hide suggestions',
  listLabel: 'Suggestions',
  searchErrorHint: 'Keep your text or edit it to search again.',
  empty: 'No suggestions available',
  noMatches: 'No matching suggestions',
  noMatchesHint: 'You can use your text as entered.',
};
