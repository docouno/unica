import { useId, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, RefObject } from 'react';
import { cx } from '../../core/cx.js';
import { mergeFamilyMessages, useUnicaMessages } from '../../core/messages.js';
import type { CommandPaletteMessages } from '../../core/messages.js';
import { Modal, ModalContent } from '../Modal/index.js';
import { COMMAND_PALETTE_WIDTH } from './consts.js';
import { CommandPaletteContext } from './context.js';
import type { CommandPaletteContextValue } from './context.js';
import { createCommandNavigation } from './navigation.js';
import type { CommandPaletteProps } from './types.js';
import './command-palette.css';

const DEFAULT_MESSAGES: CommandPaletteMessages = {
  dialogLabel: 'Command palette',
  clearSearch: 'Clear search',
  resultsLabel: 'Search results',
};

interface CommandPaletteSessionProps {
  readonly children: ReactNode;
  readonly messages: CommandPaletteMessages;
  readonly inputRef: RefObject<HTMLInputElement | null>;
}

function CommandPaletteSession({
  children,
  messages,
  inputRef,
}: CommandPaletteSessionProps): ReactElement {
  const defaultListId = useId();
  const [listId, setListId] = useState<string | null>(null);
  const [navigation] = useState(createCommandNavigation);
  const contextValue = useMemo<CommandPaletteContextValue>(
    () => ({ messages, inputRef, defaultListId, listId, setListId, navigation }),
    [messages, inputRef, defaultListId, listId, navigation],
  );

  return (
    <CommandPaletteContext value={contextValue}>
      <div className="unica-command-shell">{children}</div>
    </CommandPaletteContext>
  );
}

/** Hosts a top-positioned keyboard-first command palette dialog. */
export function CommandPalette({
  children,
  open,
  onOpenChange,
  width = 'm',
  dismissOnBackdrop = true,
  returnFocus,
  messages,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ref,
  ...dialogProps
}: CommandPaletteProps): ReactElement {
  const providerMessages = useUnicaMessages('commandPalette');
  const resolvedMessages = useMemo(
    () => mergeFamilyMessages(DEFAULT_MESSAGES, providerMessages, messages),
    [providerMessages, messages],
  );
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resolvedWidth = Object.hasOwn(COMMAND_PALETTE_WIDTH, width) ? width : 'm';

  return (
    <Modal onOpenChange={onOpenChange} open={open} ref={ref}>
      <ModalContent
        {...dialogProps}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : resolvedMessages.dialogLabel)}
        aria-labelledby={ariaLabelledBy}
        className={cx('unica-command-palette', className)}
        dismissOnBackdrop={dismissOnBackdrop}
        initialFocus={inputRef}
        placement="top"
        returnFocus={returnFocus}
        size="s"
        width={resolvedWidth}
      >
        <CommandPaletteSession inputRef={inputRef} messages={resolvedMessages}>
          {children}
        </CommandPaletteSession>
      </ModalContent>
    </Modal>
  );
}
