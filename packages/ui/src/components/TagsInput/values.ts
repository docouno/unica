import { warnOnce } from '../../core/devWarning.js';
import type { TagsInputMessages } from './types.js';

export const defaultTagsInputMessages: TagsInputMessages = {
  add: 'Add',
  addLabel: 'Add tags',
  placeholder: '',
  emptyReadOnly: 'No tags',
  unaddedDraft: 'Unadded draft',
  limitReached: 'No tags can be added.',
  pendingDraft: 'Add or clear the draft before continuing.',
  required: 'Add at least one tag.',
  invalidNormalized: 'Each tag must contain text on a single line.',
  removeLabel: (value) => `Remove ${value}`,
  added: (count) => (count === 1 ? 'Tag added.' : `${count} tags added.`),
  removed: (value) => `Removed ${value}.`,
  duplicate: (value) => `“${value}” is already included.`,
  invalidLine: (line, reason) => `Nothing added. Line ${line}: ${reason}`,
  limitExceeded: (max, remaining) =>
    `Nothing added. This batch exceeds the ${max}-tag limit. ${remaining} ${remaining === 1 ? 'place' : 'places'} available.`,
  atCapacity: (count, max) =>
    count === max
      ? 'Remove a tag to add another.'
      : `Remove ${count - max + 1} tags to add another.`,
};

export const emptyTags: readonly string[] = [];

export function sameTags(left: readonly string[], right: readonly string[]): boolean {
  return (
    left === right || (left.length === right.length && left.every((tag, i) => tag === right[i]))
  );
}

function isTag(value: string): boolean {
  return typeof value === 'string' && Boolean(value.trim()) && !/[\r\n]/.test(value);
}

export function acceptedTags(value: readonly string[]): readonly string[] {
  const projected = new Set(value.filter(isTag));
  if (projected.size === value.length) {
    return value;
  }
  warnOnce(
    'tags-input-values',
    'TagsInput values must be unique nonempty strings on a single line.',
  );
  return [...projected];
}

export function draftText(value: string): string {
  return value.replace(/\r\n?/g, '\n');
}

interface BatchOptions {
  readonly max: number | undefined;
  readonly messages: TagsInputMessages;
  readonly normalize: ((value: string) => string) | undefined;
  readonly validate: ((value: string) => string | undefined) | undefined;
}

type ParsedBatch =
  | { readonly kind: 'empty' }
  | { readonly kind: 'reject'; readonly reason: string }
  | { readonly kind: 'accept'; readonly additions: readonly string[] };

export function parseBatch(
  text: string,
  tags: readonly string[],
  { max, messages, normalize, validate }: BatchOptions,
): ParsedBatch {
  const seen = new Set(tags);
  const additions: string[] = [];
  for (const [index, line] of draftText(text).split('\n').entries()) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    const value = normalize ? normalize(trimmed) : trimmed;
    const reason = !isTag(value)
      ? messages.invalidNormalized
      : seen.has(value)
        ? messages.duplicate(value)
        : validate?.(value)?.trim() || undefined;
    if (reason !== undefined) {
      return { kind: 'reject', reason: messages.invalidLine(index + 1, reason) };
    }
    additions.push(value);
    seen.add(value);
  }
  if (additions.length === 0) {
    return { kind: 'empty' };
  }
  if (max !== undefined && additions.length + tags.length > max) {
    return { kind: 'reject', reason: messages.limitExceeded(max, Math.max(0, max - tags.length)) };
  }
  return { kind: 'accept', additions };
}
