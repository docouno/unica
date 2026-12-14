import { createContext, createElement, use, useState } from 'react';
import type { Context, ReactElement, ReactNode } from 'react';
import type { STATUS } from '../consts.js';

export interface AppShellMessages {
  readonly skipToContent: string;
  readonly canvas: string;
  readonly navigation: string;
  readonly inspector: string;
  readonly workspaceSections: string;
  readonly showNavigation: string;
  readonly hideNavigation: string;
  readonly showInspector: string;
  readonly hideInspector: string;
  readonly closeNavigation: string;
  readonly closeInspector: string;
  readonly resizeNavigation: string;
  readonly resizeInspector: string;
}

export interface BreadcrumbMessages {
  readonly ancestors: string;
  readonly closeAncestors: string;
}

export type CalendarNavigationUnit = 'month' | 'year' | 'year-page';

export interface CalendarMessages {
  readonly chooseDate: string;
  readonly chooseRange: string;
  readonly viewDate: string;
  readonly viewRange: string;
  readonly closeCalendar: string;
  readonly clearDate: string;
  readonly clearRange: string;
  readonly today: string;
  readonly readOnly: string;
  readonly noAvailableDates: string;
  readonly chooseFirstDate: string;
  readonly requiredDate: string;
  readonly requiredRange: string;
  readonly confirmDate: string;
  readonly confirmRange: string;
  readonly reversedRange: string;
  readonly unavailableInterior: string;
  readonly invalidConstraints: string;
  readonly rangeStart: string;
  readonly rangeEnd: string;
  readonly oneDayRange: string;
  readonly previous: (unit: CalendarNavigationUnit) => string;
  readonly next: (unit: CalendarNavigationUnit) => string;
  readonly chooseMonth: (monthLabel: string) => string;
  readonly chooseYear: (yearLabel: string) => string;
  readonly chooseLastDate: (firstDateLabel: string) => string;
  readonly previewDays: (count: number) => string;
  readonly selectedDays: (count: number) => string;
  readonly invalidDate: (example: string) => string;
  readonly invalidRange: (example: string) => string;
  readonly beforeMin: (minLabel: string) => string;
  readonly afterMax: (maxLabel: string) => string;
  readonly unavailableDate: (dayLabel: string) => string;
  readonly minRangeDays: (count: number) => string;
  readonly maxRangeDays: (count: number) => string;
}

export interface CopyButtonMessages {
  readonly label: string;
  readonly pending: string;
  readonly success: string;
  readonly error: string;
}
export interface CodeBlockMessages {
  readonly copy: string;
  readonly listing: string;
}

export interface CommandPaletteMessages {
  readonly dialogLabel: string;
  readonly clearSearch: string;
  readonly resultsLabel: string;
}

export interface DocumentTabsMessages {
  readonly label: string;
  readonly add: string;
  readonly all: string;
  readonly pinned: string;
  readonly dirty: string;
  readonly close: (label: string) => string;
}

export interface EditablePickerMessages {
  readonly clear: string;
  readonly showOptions: string;
  readonly hideOptions: string;
  readonly listLabel: string;
  readonly loading: string;
  readonly loadingHint: string;
  readonly searchError: string;
  readonly retry: string;
  readonly searchErrorHint: string;
  readonly typeToSearch: string;
  readonly minimumQuery: (length: number) => string;
  readonly empty: string;
  readonly noMatches: string;
  readonly noMatchesHint: string;
  readonly unavailable: string;
  readonly unavailableOption: string;
  readonly pendingSelection: string;
  readonly chooseResult: string;
  readonly restore: string;
  readonly resultCount: (count: number) => string;
}

export type FileIntakeSource = 'picker' | 'drop' | 'paste';

export interface FileRejection {
  readonly code: 'too-many' | 'directory' | 'type' | 'too-large' | 'duplicate' | 'unreadable';
  readonly name: string | null;
  readonly file: File | null;
}

export interface FileIntakeResult {
  readonly source: FileIntakeSource;
  readonly accepted: readonly File[];
  readonly rejected: readonly FileRejection[];
}

export interface FileIntakeMessages {
  readonly formatSize: (bytes: number) => string;
  readonly chooseFile: string;
  readonly addFiles: string;
  readonly browse: string;
  readonly dropFile: string;
  readonly dropFiles: string;
  readonly releaseToAdd: string;
  readonly checking: string;
  readonly readOnly: string;
  readonly disabled: string;
  readonly required: string;
  readonly invitation: (multiple: boolean, browse: ReactNode) => ReactNode;
  readonly selection: (files: readonly File[], showSize: boolean) => string;
  readonly limits: (
    accept: string,
    maxSize: number | undefined,
    maxFiles: number | undefined,
  ) => string;
  readonly attempt: (
    result: FileIntakeResult,
    limits: { readonly accept: string; readonly maxSize?: number; readonly maxFiles?: number },
    committedCount: number,
  ) => string;
  readonly remove: (name: string) => string;
}

export type FileListItemState =
  | { readonly phase: 'selected' | 'queued' | 'success'; readonly label?: string | undefined }
  | {
      readonly phase: 'uploading' | 'verifying';
      readonly label?: string | undefined;
      readonly progress?: number | null | undefined;
    }
  | {
      readonly phase: 'paused' | 'failed';
      readonly reason: string;
      readonly progress?: number | null | undefined;
    };

export interface FileListMessages {
  readonly formatSize: (bytes: number) => string;
  readonly phase: (state: FileListItemState, name: string) => string;
  readonly removing: string;
  readonly remove: (name: string) => string;
  readonly retry: (name: string) => string;
  readonly retryAction: string;
  readonly progress: (
    name: string,
    phase: 'uploading' | 'verifying' | 'paused' | 'failed',
  ) => string;
  readonly removed: (names: readonly string[]) => string;
}

export interface PaginationMessages {
  readonly previousPage: string;
  readonly nextPage: string;
  readonly pageLabel: string;
  readonly position: string;
  readonly digits: string;
}

export interface PickerMessages {
  readonly placeholder: string;
  readonly searchLabel: string;
  readonly clearSearch: string;
  readonly clearSelection: string;
  readonly selectedValue: string;
  readonly readOnly: string;
  readonly loading: string;
  readonly updating: string;
  readonly empty: string;
  readonly unavailableGroup: string;
  readonly unavailableOption: string;
  readonly removeUnavailable: string;
  readonly unavailableDescription: string;
  readonly noMatchesHint: string;
  readonly selectedCount: (count: number) => string;
  readonly noMatches: (query: string) => string;
  readonly selectionAnnouncement: (labels: readonly string[]) => string;
}

export interface StepperMessages {
  readonly allSteps: string;
  readonly allComplete: string;
  readonly markerNumber: (index: number) => string;
  readonly position: (index: number, total: number) => string;
  readonly completedCount: (count: number, total: number) => string;
  readonly stepLabel: (index: number, label: string, completed: boolean) => string;
  readonly needsAttention: (message?: string) => string;
  readonly checkStep: (label: string) => string;
}

export interface StickyActionBarMessages {
  readonly label: string;
}

export interface TabsListMessages {
  readonly scrollBack: string;
  readonly scrollForward: string;
}

export interface TagGroupMessages {
  readonly empty: string;
  readonly more: (hiddenCount: number) => string;
  readonly less: string;
  readonly moreLabel: (hiddenCount: number) => string;
  readonly lessLabel: string;
  readonly removed: (labels: readonly string[]) => string;
}

export interface TagsInputMessages {
  readonly add: string;
  readonly addLabel: string;
  readonly placeholder: string;
  readonly emptyReadOnly: string;
  readonly unaddedDraft: string;
  readonly limitReached: string;
  readonly pendingDraft: string;
  readonly required: string;
  readonly invalidNormalized: string;
  readonly removeLabel: (value: string) => string;
  readonly added: (count: number) => string;
  readonly removed: (value: string) => string;
  readonly duplicate: (value: string) => string;
  readonly invalidLine: (line: number, reason: string) => string;
  readonly limitExceeded: (max: number, remaining: number) => string;
  readonly atCapacity: (count: number, max: number) => string;
}

export type ToastStatus = (typeof STATUS)['neutral' | 'info' | 'success' | 'warning' | 'danger'];

export interface ToastMessages {
  readonly regionLabel: string;
  readonly listLabel: string;
  readonly actionsLabel: string;
  readonly dismissAll: string;
  readonly dismiss: (title: string) => string;
  readonly dismissAllLabel: (count: number) => string;
  readonly expand: (count: number) => string;
  readonly collapse: (count: number) => string;
  readonly summary: (count: number, hiddenIssues: number) => string;
  readonly stateLabel: (status: ToastStatus, loading: boolean) => string;
}

export interface TreeViewMessages {
  readonly emptyTree: string;
  readonly emptyBranch: string;
}

export interface UnicaMessageFamilies {
  readonly appShell: AppShellMessages;
  readonly breadcrumb: BreadcrumbMessages;
  readonly calendar: CalendarMessages;
  readonly copyButton: CopyButtonMessages;
  readonly codeBlock: CodeBlockMessages;
  readonly commandPalette: CommandPaletteMessages;
  readonly documentTabs: DocumentTabsMessages;
  readonly editablePicker: EditablePickerMessages;
  readonly fileIntake: FileIntakeMessages;
  readonly fileList: FileListMessages;
  readonly pagination: PaginationMessages;
  readonly picker: PickerMessages;
  readonly stepper: StepperMessages;
  readonly stickyActionBar: StickyActionBarMessages;
  readonly tabsList: TabsListMessages;
  readonly tagGroup: TagGroupMessages;
  readonly tagsInput: TagsInputMessages;
  readonly toast: ToastMessages;
  readonly treeView: TreeViewMessages;
}

export type MessageOverrides<T> = {
  readonly [Key in keyof T]?: T[Key] | undefined;
};

export type UnicaMessages = {
  readonly [Family in keyof UnicaMessageFamilies]?:
    MessageOverrides<UnicaMessageFamilies[Family]> | undefined;
};

type MessageFamilyContextMap = {
  readonly [Family in keyof UnicaMessageFamilies]: Context<
    MessageOverrides<UnicaMessageFamilies[Family]> | undefined
  >;
};

const MESSAGE_FAMILY_CONTEXTS: MessageFamilyContextMap = {
  appShell: /* @__PURE__ */ createContext<MessageOverrides<AppShellMessages> | undefined>(
    undefined,
  ),
  breadcrumb: /* @__PURE__ */ createContext<MessageOverrides<BreadcrumbMessages> | undefined>(
    undefined,
  ),
  calendar: /* @__PURE__ */ createContext<MessageOverrides<CalendarMessages> | undefined>(
    undefined,
  ),
  copyButton: /* @__PURE__ */ createContext<MessageOverrides<CopyButtonMessages> | undefined>(
    undefined,
  ),
  codeBlock: /* @__PURE__ */ createContext<MessageOverrides<CodeBlockMessages> | undefined>(
    undefined,
  ),
  commandPalette: /* @__PURE__ */ createContext<
    MessageOverrides<CommandPaletteMessages> | undefined
  >(undefined),
  documentTabs: /* @__PURE__ */ createContext<MessageOverrides<DocumentTabsMessages> | undefined>(
    undefined,
  ),
  editablePicker: /* @__PURE__ */ createContext<
    MessageOverrides<EditablePickerMessages> | undefined
  >(undefined),
  fileIntake: /* @__PURE__ */ createContext<MessageOverrides<FileIntakeMessages> | undefined>(
    undefined,
  ),
  fileList: /* @__PURE__ */ createContext<MessageOverrides<FileListMessages> | undefined>(
    undefined,
  ),
  pagination: /* @__PURE__ */ createContext<MessageOverrides<PaginationMessages> | undefined>(
    undefined,
  ),
  picker: /* @__PURE__ */ createContext<MessageOverrides<PickerMessages> | undefined>(undefined),
  stepper: /* @__PURE__ */ createContext<MessageOverrides<StepperMessages> | undefined>(undefined),
  stickyActionBar: /* @__PURE__ */ createContext<
    MessageOverrides<StickyActionBarMessages> | undefined
  >(undefined),
  tabsList: /* @__PURE__ */ createContext<MessageOverrides<TabsListMessages> | undefined>(
    undefined,
  ),
  tagGroup: /* @__PURE__ */ createContext<MessageOverrides<TagGroupMessages> | undefined>(
    undefined,
  ),
  tagsInput: /* @__PURE__ */ createContext<MessageOverrides<TagsInputMessages> | undefined>(
    undefined,
  ),
  toast: /* @__PURE__ */ createContext<MessageOverrides<ToastMessages> | undefined>(undefined),
  treeView: /* @__PURE__ */ createContext<MessageOverrides<TreeViewMessages> | undefined>(
    undefined,
  ),
};

export const LocaleContext: Context<string | undefined> = /* @__PURE__ */ createContext<
  string | undefined
>(undefined);

function shallowEqual(
  a: Readonly<Record<string, unknown>>,
  b: Readonly<Record<string, unknown>>,
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (const key of keysA) {
    if (!Object.hasOwn(b, key) || !Object.is(a[key], b[key])) {
      return false;
    }
  }
  return true;
}

export function mergePartialMessages<T extends object>(
  provider: MessageOverrides<T> | undefined,
  instance: MessageOverrides<T> | undefined,
): Partial<T> | undefined {
  if (!provider && !instance) {
    return undefined;
  }
  const merged: Record<string, unknown> = {};
  let count = 0;
  if (provider) {
    for (const key of Object.keys(provider)) {
      const value = (provider as Record<string, unknown>)[key];
      if (value !== undefined) {
        merged[key] = value;
        count++;
      }
    }
  }
  if (instance) {
    for (const key of Object.keys(instance)) {
      const value = (instance as Record<string, unknown>)[key];
      if (value !== undefined) {
        if (!Object.hasOwn(merged, key)) {
          count++;
        }
        merged[key] = value;
      }
    }
  }
  if (count === 0) {
    return undefined;
  }
  if (provider && shallowEqual(provider, merged)) {
    return provider;
  }
  return merged as Partial<T>;
}

export function mergeFamilyMessages<T extends object>(
  defaults: T,
  provider: MessageOverrides<T> | undefined,
  instance: MessageOverrides<T> | undefined,
): T {
  if (!provider && !instance) {
    return defaults;
  }
  const result = { ...defaults } as Record<string, unknown>;
  if (provider) {
    for (const key of Object.keys(provider)) {
      const value = (provider as Record<string, unknown>)[key];
      if (value !== undefined && Object.hasOwn(defaults, key)) {
        result[key] = value;
      }
    }
  }
  if (instance) {
    for (const key of Object.keys(instance)) {
      const value = (instance as Record<string, unknown>)[key];
      if (value !== undefined && Object.hasOwn(defaults, key)) {
        result[key] = value;
      }
    }
  }
  return result as T;
}

function useStabilizedFamilyMessages<T extends object>(
  parent: MessageOverrides<T> | undefined,
  child: MessageOverrides<T> | undefined,
): MessageOverrides<T> | undefined {
  const merged = child === undefined ? parent : mergePartialMessages(parent, child);
  const [stable, setStable] = useState<MessageOverrides<T> | undefined>(merged);
  if (merged === stable) {
    return stable;
  }
  if (merged && stable && shallowEqual(stable, merged)) {
    return stable;
  }
  setStable(merged);
  return merged;
}

export function UnicaMessagesProvider({
  messages,
  children,
}: {
  readonly messages: UnicaMessages | undefined;
  readonly children: ReactNode;
}): ReactElement {
  const appShell = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.appShell),
    messages?.appShell,
  );
  const breadcrumb = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.breadcrumb),
    messages?.breadcrumb,
  );
  const calendar = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.calendar),
    messages?.calendar,
  );
  const copyButton = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.copyButton),
    messages?.copyButton,
  );
  const codeBlock = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.codeBlock),
    messages?.codeBlock,
  );
  const commandPalette = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.commandPalette),
    messages?.commandPalette,
  );
  const documentTabs = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.documentTabs),
    messages?.documentTabs,
  );
  const editablePicker = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.editablePicker),
    messages?.editablePicker,
  );
  const fileIntake = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.fileIntake),
    messages?.fileIntake,
  );
  const fileList = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.fileList),
    messages?.fileList,
  );
  const pagination = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.pagination),
    messages?.pagination,
  );
  const picker = useStabilizedFamilyMessages(use(MESSAGE_FAMILY_CONTEXTS.picker), messages?.picker);
  const stepper = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.stepper),
    messages?.stepper,
  );
  const stickyActionBar = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.stickyActionBar),
    messages?.stickyActionBar,
  );
  const tabsList = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.tabsList),
    messages?.tabsList,
  );
  const tagGroup = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.tagGroup),
    messages?.tagGroup,
  );
  const tagsInput = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.tagsInput),
    messages?.tagsInput,
  );
  const toast = useStabilizedFamilyMessages(use(MESSAGE_FAMILY_CONTEXTS.toast), messages?.toast);
  const treeView = useStabilizedFamilyMessages(
    use(MESSAGE_FAMILY_CONTEXTS.treeView),
    messages?.treeView,
  );

  const families = createElement(
    MESSAGE_FAMILY_CONTEXTS.appShell,
    { value: appShell },
    createElement(
      MESSAGE_FAMILY_CONTEXTS.calendar,
      { value: calendar },
      createElement(
        MESSAGE_FAMILY_CONTEXTS.commandPalette,
        { value: commandPalette },
        createElement(
          MESSAGE_FAMILY_CONTEXTS.documentTabs,
          { value: documentTabs },
          createElement(
            MESSAGE_FAMILY_CONTEXTS.editablePicker,
            { value: editablePicker },
            createElement(
              MESSAGE_FAMILY_CONTEXTS.fileIntake,
              { value: fileIntake },
              createElement(
                MESSAGE_FAMILY_CONTEXTS.fileList,
                { value: fileList },
                createElement(
                  MESSAGE_FAMILY_CONTEXTS.pagination,
                  { value: pagination },
                  createElement(
                    MESSAGE_FAMILY_CONTEXTS.picker,
                    { value: picker },
                    createElement(
                      MESSAGE_FAMILY_CONTEXTS.stepper,
                      { value: stepper },
                      createElement(
                        MESSAGE_FAMILY_CONTEXTS.tabsList,
                        { value: tabsList },
                        createElement(
                          MESSAGE_FAMILY_CONTEXTS.stickyActionBar,
                          { value: stickyActionBar },
                          createElement(
                            MESSAGE_FAMILY_CONTEXTS.tagGroup,
                            { value: tagGroup },
                            createElement(
                              MESSAGE_FAMILY_CONTEXTS.tagsInput,
                              { value: tagsInput },
                              createElement(
                                MESSAGE_FAMILY_CONTEXTS.toast,
                                { value: toast },
                                createElement(
                                  MESSAGE_FAMILY_CONTEXTS.treeView,
                                  { value: treeView },
                                  children,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  return createElement(
    MESSAGE_FAMILY_CONTEXTS.breadcrumb,
    { value: breadcrumb },
    createElement(
      MESSAGE_FAMILY_CONTEXTS.copyButton,
      { value: copyButton },
      createElement(MESSAGE_FAMILY_CONTEXTS.codeBlock, { value: codeBlock }, families),
    ),
  );
}

export function useUnicaLocale(): string | undefined {
  return use(LocaleContext);
}

export function useUnicaMessages<K extends keyof UnicaMessageFamilies>(
  family: K,
): MessageOverrides<UnicaMessageFamilies[K]> | undefined {
  return use(MESSAGE_FAMILY_CONTEXTS[family]);
}
