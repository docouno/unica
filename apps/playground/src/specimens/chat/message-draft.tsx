import {
  Button,
  TagGroup,
  IconButton,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@docouno/unica';
import {
  BookOpenIcon,
  CaretDownIcon,
  FileTextIcon,
  PaperclipIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ChatComposer } from '../../prototypes/chat/chat.proto.js';

export const checklist = 'Release checklist';
const notes = [checklist, 'Support handoff'] as const;
export type ReplyMode = 'Auto' | 'Read only';

export interface DraftMessage {
  text: string;
  notes: readonly string[];
  files: readonly string[];
  mode: ReplyMode;
}

export function MessageDraft({
  assistant,
  jump,
  initialContext,
  sampleFile,
  formMarker,
  stop,
  send,
}: {
  assistant: boolean;
  jump: ReactNode;
  initialContext: boolean;
  sampleFile?: string | undefined;
  formMarker?: { readonly 'data-wb-form': '' } | undefined;
  stop?: (() => void) | undefined;
  send: (draft: DraftMessage) => void;
}): ReactElement {
  const [selected, setSelected] = useState<readonly string[]>(initialContext ? [checklist] : []);
  const [files, setFiles] = useState<readonly { id: string; name: string }[]>(() =>
    sampleFile ? [{ id: 'file-0', name: sampleFile }] : [],
  );
  const sequence = useRef(0);
  const addButton = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<ReplyMode>('Auto');
  const input = useRef<HTMLInputElement>(null);
  function addFiles(batch: readonly File[]): void {
    const added = batch.map((file) => ({ id: `file-${++sequence.current}`, name: file.name }));
    setFiles((previous) => [...previous, ...added]);
  }
  function toggleNote(note: string, checked: boolean): void {
    setSelected((previous) =>
      checked ? [...previous, note] : previous.filter((item) => item !== note),
    );
  }
  const items = [
    ...selected.map((note) => ({
      id: note,
      label: note,
      iconLeft: BookOpenIcon,
      removeLabel: `Remove ${note}`,
    })),
    ...files.map(({ id, name }) => ({
      id,
      label: name,
      iconLeft: FileTextIcon,
      removeLabel: `Remove ${name}`,
    })),
  ];
  return (
    <ChatComposer
      {...formMarker}
      hasAttachment={files.length > 0}
      placeholder={assistant ? 'Ask a follow-up…' : 'Reply to the team…'}
      onStop={stop}
      onFiles={addFiles}
      attachments={
        items.length > 0 && (
          <>
            <TagGroup
              aria-label="Attached pages and files"
              size="s"
              items={items}
              emptyFocusRef={addButton}
              onRemove={(id) => {
                if (items.length === 1) {
                  addButton.current?.focus();
                }
                if (selected.includes(id)) {
                  toggleNote(id, false);
                } else {
                  setFiles((previous) => previous.filter((file) => file.id !== id));
                }
              }}
            />
            {selected.map((note) => (
              <input key={note} type="hidden" name="context" value={note} />
            ))}
            {files.map((file) => (
              <input key={file.id} type="hidden" name="attachmentName" value={file.name} />
            ))}
          </>
        )
      }
      tools={
        <>
          <input
            ref={input}
            hidden
            type="file"
            multiple
            onChange={(event) => {
              addFiles(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = '';
            }}
          />
          <Menu size="s">
            <MenuTrigger asChild>
              <IconButton
                variant="ghost"
                size="s"
                ref={addButton}
                icon={PlusIcon}
                aria-label="Add to message"
                title="Add to message"
              />
            </MenuTrigger>
            <MenuContent align="start">
              <MenuItem icon={PaperclipIcon} onClick={() => input.current?.click()}>
                Upload files…
              </MenuItem>
              <MenuSeparator />
              <MenuGroup aria-label="Notebook pages">
                <MenuLabel>Notebook pages</MenuLabel>
                {notes.map((note) => (
                  <MenuCheckboxItem
                    key={note}
                    icon={BookOpenIcon}
                    checked={selected.includes(note)}
                    onCheckedChange={(checked) => toggleNote(note, checked)}
                  >
                    {note}
                  </MenuCheckboxItem>
                ))}
              </MenuGroup>
            </MenuContent>
          </Menu>
          {jump}
          {assistant && (
            <Menu size="s">
              <MenuTrigger asChild>
                <Button
                  size="s"
                  variant="ghost"
                  iconRight={CaretDownIcon}
                  aria-label={`Response mode: ${mode}`}
                >
                  {mode}
                </Button>
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup
                  aria-label="Response mode"
                  value={mode}
                  onValueChange={(value) => setMode(value === 'Read only' ? 'Read only' : 'Auto')}
                >
                  <MenuRadioItem value="Auto" description="Review notes and suggest changes">
                    Auto
                  </MenuRadioItem>
                  <MenuRadioItem value="Read only" description="Answer without proposing an edit">
                    Read only
                  </MenuRadioItem>
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          )}
        </>
      }
      onSend={(text) => {
        send({ text, notes: selected, files: files.map((file) => file.name), mode });
        setFiles([]);
      }}
    />
  );
}
