import { Component } from 'react';
import type { ReactElement, RefObject } from 'react';
import { composedContains, getDeepActiveElement, getRootNodeSafe } from '../../core/dom.js';
import { isLiveFocusElement } from '../../core/focus-transfer.js';
import { focusElement } from '../../core/overlay/dom.js';

export const ROVING_CONTROL =
  '[data-unica-calendar-date][tabindex="0"], [data-unica-calendar-option][tabindex="0"]';

export function calendarActiveControl(root: HTMLElement): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(ROVING_CONTROL);
}

export function calendarScopeFocus(scope: HTMLElement): Element | null {
  const doc = scope.ownerDocument;
  return getDeepActiveElement(doc, getRootNodeSafe(scope)) ?? getDeepActiveElement(doc);
}

export interface CalendarFocusIntent {
  readonly from: Element | null;
  readonly selector: string;
}

interface CalendarFocusProps {
  readonly children: ReactElement;
  readonly root: RefObject<HTMLDivElement | null>;
  readonly getScope: (() => HTMLElement | null) | undefined;
  readonly enabled: boolean;
  readonly fallbackSelector: string;
  readonly intent: RefObject<CalendarFocusIntent | null>;
}

/** Capture focus before React removes or disables any host child in the scope. */
export class CalendarFocus extends Component<
  CalendarFocusProps,
  Record<never, never>,
  Element | null
> {
  getSnapshotBeforeUpdate(): Element | null {
    const scope = this.props.getScope?.() ?? this.props.root.current;
    if (!scope || !this.props.enabled) {
      return null;
    }
    const focused = calendarScopeFocus(scope);
    return composedContains(scope, focused) ? focused : null;
  }

  componentDidUpdate(
    _previous: CalendarFocusProps,
    _state: Record<never, never>,
    previousFocus: Element | null,
  ): void {
    const { enabled, root, getScope, intent, fallbackSelector } = this.props;
    const request = intent.current;
    intent.current = null;
    const calendar = root.current;
    const scope = getScope?.() ?? calendar;
    if (!enabled || !calendar || !scope || !isLiveFocusElement(scope)) {
      return;
    }
    const doc = scope.ownerDocument;
    const active = calendarScopeFocus(scope);
    const empty = !active || active === doc.body || active === doc.documentElement;
    const explicit = request !== null && (active === request.from || empty);
    const lost =
      previousFocus !== null &&
      (!composedContains(scope, previousFocus) || !isLiveFocusElement(previousFocus));
    const repair = lost && (active === previousFocus || empty);
    if (explicit || repair) {
      const selector = explicit ? request.selector : fallbackSelector;
      focusElement(
        calendar.querySelector<HTMLButtonElement>(selector) ?? calendarActiveControl(calendar),
        doc,
      );
    }
  }

  render(): ReactElement {
    return this.props.children;
  }
}
