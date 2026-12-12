import type {
  AppShellMessages,
  AppShellProps,
  BuiltinIconAdapterName,
  ButtonSize,
  CardVariant,
  CommandPaletteMessages,
  CommandPaletteProps,
  IconButtonSize,
  MessageOverrides,
  PaginationProps,
  ThemeConfig,
  TreeViewProps,
  UnicaComponentDefaults,
  UnicaMessages,
  UnicaProviderProps,
} from '../src/index.js';
import type {
  IconButtonSize as ServerIconButtonSize,
  MessageOverrides as ServerMessageOverrides,
} from '../src/server.js';

const actionSize: ButtonSize = 's';
const squareSize: IconButtonSize = 'l';
export const serverSquareSize: ServerIconButtonSize = squareSize;

export const supportedTheme = {
  preset: 'soft-dark',
  defaults: { Button: { size: actionSize }, IconButton: { size: squareSize }, Icon: { size: 'm' } },
} satisfies ThemeConfig;

export const lucideAdapter: BuiltinIconAdapterName = 'lucide';
export const outlineCard: CardVariant = 'outline';
export const providerMessages: UnicaMessages = {
  appShell: { canvas: 'Workspace', navigation: undefined },
  calendar: { today: 'Today' },
  commandPalette: { dialogLabel: 'Commands', clearSearch: undefined, resultsLabel: 'Matches' },
  documentTabs: { add: 'New tab' },
  editablePicker: { clear: 'Clear' },
  fileIntake: { chooseFile: 'Pick file', formatSize: (bytes) => `${bytes} B` },
  fileList: { removing: 'Removing' },
  pagination: { nextPage: 'Next', previousPage: undefined },
  picker: { placeholder: 'Select' },
  stepper: { allSteps: 'Steps' },
  tabsList: { scrollBack: 'Back' },
  tagGroup: { empty: 'None' },
  tagsInput: { add: 'Add' },
  toast: { dismissAll: 'Clear all' },
  treeView: { emptyTree: 'Empty', emptyBranch: undefined },
};

// MessageOverrides<T> accepts explicit `undefined` values uniformly on provider and component props
// under exactOptionalPropertyTypes: true.
export const appShellOverrides: MessageOverrides<AppShellMessages> = {
  canvas: 'Stage',
  skipToContent: undefined,
};
export const paletteOverrides: ServerMessageOverrides<CommandPaletteMessages> = {
  dialogLabel: 'Palette',
  clearSearch: undefined,
};
export const appShellPropCheck: AppShellProps['messages'] = appShellOverrides;
export const palettePropCheck: CommandPaletteProps['messages'] = paletteOverrides;
export const paginationPropCheck: PaginationProps['messages'] = {
  nextPage: 'Next',
  previousPage: undefined,
};
export const treePropCheck: TreeViewProps['messages'] = {
  emptyTree: 'Empty',
  emptyBranch: undefined,
};
export const providerProps: UnicaProviderProps = {
  children: null,
  theme: supportedTheme,
  overrides: { Button: { size: 'l' }, IconButton: { size: undefined } },
  iconAdapter: 'lucide',
  locale: 'en-US',
  messages: providerMessages,
};

export const unknownFamily = {
  // @ts-expect-error Families opt into configurable defaults.
  Icons: { size: 'm' },
} satisfies UnicaComponentDefaults;

export const unknownAxis = {
  Icon: {
    size: 'm',
    // @ts-expect-error Event handlers are not defaults.
    onClick: (): void => {},
  },
} satisfies UnicaComponentDefaults;

export const unknownSize = {
  Icon: {
    // @ts-expect-error Only the approved Icon sizes are available.
    size: 'xl',
  },
} satisfies UnicaComponentDefaults;

export const invalidActionDefaults = {
  Button: {
    size: 's',
    // @ts-expect-error Button defaults expose only size.
    tone: 'neutral',
  },
  IconButton: {
    // @ts-expect-error IconButton shares the s/m/l action sizes.
    size: 'xl',
  },
} satisfies UnicaComponentDefaults;

export const invalidButtonTheme = {
  preset: 'frost-dark',
  defaults: {
    Button: {
      // @ts-expect-error Theme defaults cannot configure refs.
      ref: (): void => {},
    },
  },
} satisfies ThemeConfig;
