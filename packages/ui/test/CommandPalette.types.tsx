import { createRef } from 'react';
import type { ReactElement } from 'react';
import {
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteFooter,
  CommandPaletteGroup,
  CommandPaletteHint,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  CommandTrigger,
  defineGlyph,
  Kbd,
} from '../src/index.js';
import type {
  CommandPaletteEmptyProps,
  CommandPaletteFooterProps,
  CommandPaletteGroupProps,
  CommandPaletteHintAlign,
  CommandPaletteHintProps,
  CommandPaletteInputProps,
  CommandPaletteItemProps,
  CommandPaletteListProps,
  CommandPaletteMessages,
  CommandPaletteProps,
  CommandPaletteSelectDetail,
  CommandPaletteWidth,
  CommandTriggerProps,
  CommandTriggerSize,
  CommandTriggerWidth,
} from '../src/server.js';

export function commandPaletteTypeCases(
  width: CommandPaletteWidth,
  triggerSize: CommandTriggerSize,
  triggerWidth: CommandTriggerWidth,
  hintAlign: CommandPaletteHintAlign,
  messages: Partial<CommandPaletteMessages>,
  paletteProps: CommandPaletteProps,
  inputProps: CommandPaletteInputProps,
  listProps: CommandPaletteListProps,
  groupProps: CommandPaletteGroupProps,
  itemProps: CommandPaletteItemProps,
  emptyProps: CommandPaletteEmptyProps,
  footerProps: CommandPaletteFooterProps,
  hintProps: CommandPaletteHintProps,
  triggerProps: CommandTriggerProps,
): ReactElement {
  const glyph = defineGlyph(() => null);
  const triggerRef = createRef<HTMLButtonElement>();
  const dialogRef = createRef<HTMLDialogElement>();
  const inputRef = createRef<HTMLInputElement>();

  const onSelect = (detail: CommandPaletteSelectDetail): void => {
    const openInNewTab: boolean = detail.newTab;
    void openInNewTab;
  };

  // @ts-expect-error CommandTrigger only supports s, m, or l sizes.
  const invalidSize = <CommandTrigger size="xl" />;
  // @ts-expect-error CommandTrigger does not allow overriding native button type.
  const invalidType = <CommandTrigger type="submit" />;
  // @ts-expect-error CommandPaletteItem requires a string value.
  const missingValue = <CommandPaletteItem title="Missing" />;
  // @ts-expect-error CommandPaletteHint align only supports start or end.
  const invalidAlign = <CommandPaletteHint align="center">Close</CommandPaletteHint>;
  // @ts-expect-error CommandPalette width only supports s, m, or l.
  const invalidWidth = <CommandPalette width="xl">Items</CommandPalette>;
  void [invalidSize, invalidType, missingValue, invalidAlign, invalidWidth];

  return (
    <>
      <CommandTrigger
        {...triggerProps}
        icon={glyph}
        placeholder="Search…"
        ref={triggerRef}
        shortcut={['⌘', 'K']}
        size={triggerSize}
        width={triggerWidth}
      />
      <CommandPalette
        {...paletteProps}
        messages={messages}
        ref={dialogRef}
        returnFocus={triggerRef}
        width={width}
      >
        <CommandPaletteInput {...inputProps} icon={glyph} ref={inputRef} />
        <CommandPaletteList {...listProps}>
          <CommandPaletteGroup {...groupProps} label="Actions">
            <CommandPaletteItem
              {...itemProps}
              icon={glyph}
              onSelect={onSelect}
              trailing={<Kbd size="s">⌘N</Kbd>}
              value="new"
            />
          </CommandPaletteGroup>
          <CommandPaletteEmpty {...emptyProps}>No matches</CommandPaletteEmpty>
        </CommandPaletteList>
        <CommandPaletteFooter {...footerProps}>
          <CommandPaletteHint {...hintProps} align={hintAlign}>
            Esc Close
          </CommandPaletteHint>
        </CommandPaletteFooter>
      </CommandPalette>
    </>
  );
}
