import { warnOnce } from '../../core/devWarning.js';
import type { DocumentTabItem, DocumentTabsMessages } from './types.js';

export const defaultMessages: DocumentTabsMessages = {
  label: 'Open documents',
  add: 'Open another document',
  all: 'All open documents',
  pinned: 'Pinned',
  dirty: 'Unsaved changes',
  close: (label) => `Close ${label}`,
};

export function orderedDocuments(items: readonly DocumentTabItem[]): DocumentTabItem[] {
  const values = new Set<string>();
  const pinned: DocumentTabItem[] = [];
  const rest: DocumentTabItem[] = [];
  for (const item of items) {
    if (!item.label.trim() || !item.value.trim()) {
      warnOnce('document-tabs-empty', 'DocumentTabs items require a nonempty label and value.');
      continue;
    }
    if (values.has(item.value)) {
      warnOnce('document-tabs-duplicate', 'DocumentTabs items must have unique values.');
      continue;
    }
    values.add(item.value);
    (item.pinned ? pinned : rest).push(item);
  }
  return pinned.concat(rest);
}

export function nextDocument(
  removed: string,
  previous: readonly DocumentTabItem[],
  documents: readonly DocumentTabItem[],
): string | null {
  const index = previous.findIndex((item) => item.value === removed);
  const remaining = new Set(documents.map((item) => item.value));
  for (const item of previous.slice(index + 1)) {
    if (remaining.has(item.value)) {
      return item.value;
    }
  }
  for (let i = index - 1; i >= 0; i--) {
    const item = previous[i];
    if (item && remaining.has(item.value)) {
      return item.value;
    }
  }
  return documents[0]?.value ?? null;
}
