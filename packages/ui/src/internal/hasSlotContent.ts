import { Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';

/** Omit empty optional slots while preserving zero and opaque user components. */
export function hasSlotContent(node: ReactNode): boolean {
  if (typeof node === 'string') {
    return node.trim().length > 0;
  }
  if (Array.isArray(node)) {
    return node.some(hasSlotContent);
  }
  if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment) {
    return hasSlotContent(node.props.children);
  }
  return node !== null && node !== undefined && typeof node !== 'boolean';
}
