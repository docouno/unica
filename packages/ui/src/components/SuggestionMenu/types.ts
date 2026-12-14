import type { ComponentPropsWithRef } from 'react';
import type { ListboxOptionProps } from '../Listbox/index.js';
import type { EditorAnchor } from '../../internal/editor/anchor.js';
export interface Suggestion {
  readonly key: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly hint?: string | undefined;
  readonly icon?: ListboxOptionProps['iconLeft'] | undefined;
  readonly disabled?: boolean | undefined;
}

export interface SuggestionNavigationOptions {
  readonly loop?: boolean | undefined;
  readonly open: boolean;
  readonly options: readonly Suggestion[];
  readonly onChoose: (key: string) => void;
  readonly onDismiss: () => void;
}

export interface SuggestionMenuState extends Omit<SuggestionNavigationOptions, 'loop'> {
  readonly id: string;
  readonly activeKey: string | undefined;
  readonly optionId: (key: string) => string;
  readonly revision: number;
}

export interface SuggestionNavigation {
  readonly menuProps: SuggestionMenuState;
  readonly editorProps: {
    readonly 'aria-controls'?: string | undefined;
    readonly 'aria-activedescendant'?: string | undefined;
  };
  readonly handleKey: (event: KeyboardEvent) => boolean;
}

export interface SuggestionMenuProps
  extends
    Omit<
      ComponentPropsWithRef<'div'>,
      'children' | 'dangerouslySetInnerHTML' | 'role' | 'popover' | 'id' | 'tabIndex'
    >,
    SuggestionMenuState {
  readonly anchor?: EditorAnchor | undefined;
  readonly label: string;
  readonly emptyMessage: string;
}
