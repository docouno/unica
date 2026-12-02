import { Component, useId, useRef } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode, RefObject } from 'react';
import { afterDispatch } from '../../core/activation.js';
import { cx } from '../../core/cx.js';
import { warnOnce } from '../../core/devWarning.js';
import { getDeepActiveElement, getRootNodeSafe, matchesSafe } from '../../core/dom.js';
import { useControllableState } from '../../core/useControllableState.js';
import { CaretGlyph } from '../../internal/glyphs/index.js';
import type { NavigationNode } from '../../internal/navigation/collection.js';
import { isPrimaryActivation, isSameContextClick } from '../../internal/navigation/links.js';
import { RowContent } from '../../internal/navigation/RowContent.js';
import type { NavItemProps } from './types.js';

/** Declares one destination or disclosure within a NavList. */
export const NavItem: (props: NavItemProps) => null = () => {
  warnOnce('NavItem.parent', 'Declare NavItem inside a NavList.');
  return null;
};

interface DisclosureProps {
  readonly open: boolean;
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly content: RefObject<HTMLUListElement | null>;
  readonly children: ReactNode;
}

// Record the focused descendant before a controlled collapse hides its list.
class DisclosureFocus extends Component<DisclosureProps> {
  override getSnapshotBeforeUpdate(previous: DisclosureProps): Element | null {
    const list = this.props.content.current;
    if (!previous.open || this.props.open || !list) {
      return null;
    }
    const active = getDeepActiveElement(list.ownerDocument, getRootNodeSafe(list));
    return list.contains(active) ? active : null;
  }

  override componentDidUpdate(
    _previous: DisclosureProps,
    _state: unknown,
    owner: Element | null,
  ): void {
    let trigger = this.props.trigger.current;
    if (!owner || !trigger) {
      return;
    }
    const doc = trigger.ownerDocument;
    const active = getDeepActiveElement(doc, getRootNodeSafe(trigger));
    if (active && active !== owner && active !== doc.body) {
      return;
    }
    const nav = trigger.closest('nav');
    while (trigger && nav?.contains(trigger)) {
      if (!trigger.closest('[hidden]') && !matchesSafe(trigger, ':disabled')) {
        trigger.focus();
        return;
      }
      trigger = trigger.closest('ul')?.parentElement?.querySelector(':scope > button') ?? null;
    }
    nav?.focus();
  }

  override render(): ReactNode {
    return this.props.children;
  }
}

function guardButtonKey(event: KeyboardEvent<HTMLButtonElement>): void {
  if (
    (event.key === 'Enter' || event.key === ' ') &&
    (event.repeat ||
      event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229 ||
      event.shiftKey ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey)
  ) {
    event.preventDefault();
  }
}

interface NavigationRowProps {
  readonly item: NavigationNode<NavItemProps>;
  readonly value: string | null;
  readonly initialGroups: ReadonlySet<string>;
  readonly select: (value: string) => void;
  readonly activate: ((value: string) => void) | undefined;
  readonly formatCount: (count: number) => string;
}

export function NavigationRow({
  item,
  value,
  initialGroups,
  select,
  activate,
  formatCount,
}: NavigationRowProps): ReactElement {
  const {
    value: key,
    label,
    icon,
    count,
    children,
    disabled,
    href,
    target,
    rel,
    open: controlled,
    defaultOpen,
    onOpenChange,
    className,
    ...attrs
  } = item.props;
  const [open, requestOpen] = useControllableState({
    value: controlled,
    defaultValue: defaultOpen ?? initialGroups.has(key),
    onChange: onOpenChange,
  });
  const groupId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const name = count === undefined ? undefined : `${label}, ${formatCount(count)}`;
  const content = <RowContent label={label} icon={icon} count={count} />;
  const current = value === key ? 'page' : undefined;

  let row: ReactElement;
  if (children !== undefined && children !== null) {
    row = (
      <DisclosureFocus open={open} trigger={trigger} content={list}>
        <button
          type="button"
          className="unica-navigation-row"
          ref={trigger}
          aria-label={name}
          aria-expanded={open}
          aria-controls={groupId}
          disabled={disabled}
          onKeyDown={guardButtonKey}
          onClick={(event) => {
            if (isPrimaryActivation(event.nativeEvent)) {
              requestOpen(!open);
            }
          }}
        >
          <CaretGlyph direction={open ? 'down' : 'right'} className="unica-navigation-caret" />
          {content}
        </button>
        <ul className="unica-navigation-branch" id={groupId} ref={list} role="list" hidden={!open}>
          {item.children.map((node) => (
            <NavigationRow
              key={node.key}
              item={node}
              value={value}
              initialGroups={initialGroups}
              select={select}
              activate={activate}
              formatCount={formatCount}
            />
          ))}
        </ul>
      </DisclosureFocus>
    );
  } else if (href !== undefined) {
    row = (
      <a
        className="unica-navigation-row"
        aria-current={current}
        aria-label={name}
        href={disabled ? undefined : href}
        target={target}
        rel={rel}
        role={disabled ? 'link' : undefined}
        aria-disabled={disabled || undefined}
        onClick={(event) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          const { nativeEvent, currentTarget } = event;
          afterDispatch(nativeEvent, currentTarget, () => {
            if (currentTarget.isConnected && isSameContextClick(nativeEvent, currentTarget)) {
              select(key);
            }
          });
        }}
      >
        {content}
      </a>
    );
  } else {
    row = (
      <button
        type="button"
        className="unica-navigation-row"
        aria-current={current}
        aria-label={name}
        disabled={disabled}
        onKeyDown={guardButtonKey}
        onClick={(event) => {
          if (isPrimaryActivation(event.nativeEvent)) {
            select(key);
            activate?.(key);
          }
        }}
      >
        {content}
      </button>
    );
  }
  return (
    <li {...attrs} className={cx('unica-nav-item', className)}>
      {row}
    </li>
  );
}
