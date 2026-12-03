import type { JSX, MouseEvent, PointerEvent, RefObject } from 'react';
import { dataFlag } from '../../core/cx.js';
import type { ControlSize } from '../../core/forms/fieldAxes.js';
import { Kbd } from '../Kbd/index.js';
import { ListboxGroup, ListboxOptionRow } from '../Listbox/ListboxParts.js';
import type { EditablePickerOption, PickerEntry } from './collection.js';
import { isPickerGroup } from './collection.js';

interface PickerRowsProps<TOption extends EditablePickerOption> {
  readonly mode: 'selection' | 'completion';
  readonly entries: readonly PickerEntry<TOption>[];
  readonly id: string;
  readonly size: ControlSize;
  readonly label: string;
  readonly busy: boolean;
  readonly ids: ReadonlyMap<string, string>;
  readonly active: string | null;
  readonly keyboardFocus: boolean;
  readonly selected: string | null;
  readonly list: RefObject<HTMLDivElement | null>;
  readonly onHover: (key: string) => void;
  readonly onChoose: (key: string) => void;
}

export function keepEditorFocus(event: MouseEvent<HTMLElement>): void {
  if (event.button === 0) {
    event.preventDefault();
  }
}

export function PickerRows<TOption extends EditablePickerOption>({
  mode,
  id,
  size,
  label,
  busy,
  entries,
  ids,
  active,
  keyboardFocus,
  selected,
  list,
  onHover,
  onChoose,
}: PickerRowsProps<TOption>): JSX.Element {
  const options = entries.flatMap((entry) => (isPickerGroup(entry) ? entry.options : [entry]));
  const reserveIconSpace = options.some((row) => row.iconLeft !== undefined);
  const hasShortcuts = mode === 'completion' && options.some((row) => row.shortcut);
  function renderOption(row: TOption): JSX.Element {
    const rowId = ids.get(row.value);
    const shortcut = mode === 'completion' ? row.shortcut : undefined;
    const shortcutId = shortcut && rowId ? `${rowId}-shortcut` : undefined;
    const onPointerMove = (event: PointerEvent): void => {
      if (event.pointerType !== 'touch') {
        onHover(row.value);
      }
    };
    return (
      <ListboxOptionRow
        key={`row:${row.value}`}
        id={rowId}
        value={row.value}
        label={row.label}
        description={row.description}
        iconLeft={row.iconLeft}
        size={size}
        reserveIconSpace={reserveIconSpace}
        selected={(mode === 'selection' ? selected : active) === row.value}
        active={active === row.value}
        disabled={row.disabled}
        className="unica-editable-picker-option"
        check={mode === 'selection'}
        trailing={
          shortcut && (
            <Kbd className="unica-editable-picker-shortcut" id={shortcutId}>
              {shortcut}
            </Kbd>
          )
        }
        trailingDescription={shortcutId}
        onPointerMove={onPointerMove}
        onMouseDown={keepEditorFocus}
        onClick={(event) => {
          if (event.button === 0) {
            onChoose(row.value);
          }
        }}
      />
    );
  }
  return (
    <div
      ref={list}
      id={id}
      role="listbox"
      aria-label={label}
      aria-busy={busy || undefined}
      className="unica-listbox unica-editable-picker-list"
      data-unica-listbox-external-focus=""
      data-unica-listbox-keyboard-focus={dataFlag(keyboardFocus)}
      data-unica-editable-picker-icons={dataFlag(reserveIconSpace)}
      data-unica-editable-picker-shortcuts={dataFlag(hasShortcuts)}
    >
      {entries.map((entry) =>
        isPickerGroup(entry) ? (
          <ListboxGroup key={`group:${entry.index}`} label={entry.label}>
            {entry.options.map(renderOption)}
          </ListboxGroup>
        ) : (
          renderOption(entry)
        ),
      )}
    </div>
  );
}
