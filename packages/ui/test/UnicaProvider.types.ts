import type {
  BuiltinIconAdapterName,
  CardVariant,
  ThemeConfig,
  UnicaComponentDefaults,
  UnicaMessages,
  UnicaProviderProps,
} from '../src/index.js';

export const supportedTheme = {
  preset: 'soft-dark',
  defaults: { Icon: { size: 'm' } },
} satisfies ThemeConfig;

export const lucideAdapter: BuiltinIconAdapterName = 'lucide';
export const outlineCard: CardVariant = 'outline';
export const providerMessages: UnicaMessages = {
  appShell: { canvas: 'Workspace' },
  calendar: { today: 'Today' },
  documentTabs: { add: 'New tab' },
  editablePicker: { clear: 'Clear' },
  fileIntake: { chooseFile: 'Pick file', formatSize: (bytes) => `${bytes} B` },
  fileList: { removing: 'Removing' },
  pagination: { nextPage: 'Next' },
  picker: { placeholder: 'Select' },
  stepper: { allSteps: 'Steps' },
  tabsList: { scrollBack: 'Back' },
  tagGroup: { empty: 'None' },
  tagsInput: { add: 'Add' },
  toast: { dismissAll: 'Clear all' },
  treeView: { emptyTree: 'Empty' },
};
export const providerProps: UnicaProviderProps = {
  children: null,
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
