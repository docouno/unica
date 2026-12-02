import { Children, Fragment, isValidElement } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { warnOnce } from '../../core/devWarning.js';
import { nonBlank } from '../../core/passiveRoot.js';
import type { CollectionItem } from '../../core/collections/navigation.js';

interface ItemDeclaration {
  readonly value: string;
  readonly label: string;
  readonly children?: ReactNode | undefined;
  readonly disabled?: boolean | undefined;
  readonly hidden?: boolean | undefined;
}

export interface NavigationNode<P> extends CollectionItem {
  readonly props: P;
  readonly parentKey: string | null;
  readonly children: readonly NavigationNode<P>[];
}

export function readNavigation<P extends ItemDeclaration>(
  children: ReactNode,
  component: ComponentType<P>,
  name: string,
): readonly NavigationNode<P>[] {
  const values = new Set<string>();

  function collect(
    declarations: ReactNode,
    parentKey: string | null,
    disabled: boolean,
    result: NavigationNode<P>[],
  ): void {
    Children.forEach(declarations, (child) => {
      if (child === null) {
        return;
      }
      if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
        collect(child.props.children, parentKey, disabled, result);
        return;
      }
      if (!isValidElement<P>(child) || child.type !== component) {
        warnOnce(name + '.child', name + ' accepts item declarations, arrays, and fragments.');
        return;
      }
      const props = child.props;
      if (props.hidden) {
        return;
      }
      if (
        typeof props.value !== 'string' ||
        typeof props.label !== 'string' ||
        !nonBlank(props.value) ||
        !nonBlank(props.label)
      ) {
        warnOnce(name + '.text', name + ' items require a nonempty value and label.');
        return;
      }
      if (values.has(props.value)) {
        warnOnce(name + '.duplicate', name + ' item values must be unique.');
        return;
      }
      values.add(props.value);
      const descendants: NavigationNode<P>[] = [];
      const unavailable = disabled || props.disabled === true;
      result.push({
        key: props.value,
        label: props.label,
        props: disabled && !props.disabled ? { ...props, disabled: true } : props,
        parentKey,
        children: descendants,
      });
      collect(props.children, props.value, unavailable, descendants);
    });
  }

  const roots: NavigationNode<P>[] = [];
  collect(children, null, false, roots);
  return roots;
}
