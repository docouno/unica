// Match the exact catalog key. Include indirect SSR calls and native clipboard shortcuts.
export const exclusive = {
  ssr: [
    [
      'alert',
      'Alert hydrates quietly and resolves external landmark names on the same focused node',
    ],
    [
      'app-shell',
      'Both server-rendered shells hydrate in place with unique landmarks, IDREFs and form owners',
    ],
    [
      'avatar-image',
      'Avatar reveals a portrait completed before hydration and retains the existing lists',
    ],
    ['badge', 'Badge server markup survives hydration and retains the native root and action'],
    ['breadcrumb', 'Breadcrumb hydrates the SSR trail before measuring the compact path'],
    [
      'button',
      'Button SSR holds native invokers before hydration and restores only pending Tab stops',
    ],
    [
      'card',
      'Card hydration preserves both native nodes, their exact AX names and the focused link',
    ],
    [
      'date-pickers',
      'Calendar and early date input hydrate in a shadow or same-origin frame despite different Intl projections',
    ],
    [
      'date-pickers',
      'Date width hydrates measured dates and follows pre-hydration drafts in the fallback layout',
    ],
    [
      'disclosure',
      'Disclosure hydrates the existing panel nodes without enabling a second native command',
    ],
    [
      'editable-picker-forms',
      'Editable picker SSR preserves its native carrier, input refs, and FormField associations',
    ],
    [
      'file-attachments',
      'File attachments stay closed before hydration and open one chooser afterward',
    ],
    [
      'form-authority',
      'Node SSR carriers serialize before hydration and keep their nodes and authority',
    ],
    [
      'form-field',
      'FormField connects server labels before hydration and keeps native form authority',
    ],
    [
      'input',
      'Input adopts a pre-hydration uncontrolled edit and retains the controlled prop after hydration',
    ],
    ['kbd', 'Kbd Node SSR markup survives browser hydration with its native nodes intact'],
    ['layout', 'Layout resolves SSR geometry before hydration and resizes without React commits'],
    ['layout', 'Layout Box renders a standalone native main landmark in server markup'],
    ['menu', 'Menu actions use actual hosts, live names, navigation, and local selection state'],
    [
      'number-input',
      'NumberInput serves an accessible native editor before hydration and keeps authority after it',
    ],
    [
      'pagination',
      'Pagination SSR exposes only the chosen representation and hydrates the same anchors',
    ],
    ['pickers', 'Closed pickers submit on first server paint and hydrate the same native carrier'],
    // This SSR reservation also covers middle-click paste on disabled sources.
    [
      'popover',
      'Popover applies disabled to native links and composed sources and restores focus to an available source',
    ],
    [
      'popover',
      'Popover defaultOpen hydrates a stable closed carrier before mounting its children',
    ],
    [
      'portal-provider',
      'UnicaProvider portals inherit local host theme, color-scheme, and surface cascade across transitions and hydration',
    ],
    ['progress', 'Progress: hydration preserves both accessible labels and semantic nodes'],
    [
      'root-settings',
      'Provider settings hydrate the document, switch both root attributes, and clear the mode',
    ],
    ['root-settings', 'Provider settings clear the initial document mode on direct removal'],
    [
      'root-settings',
      'Provider settings keep a parallel root active and restore an external document mode',
    ],
    [
      'segmented-control',
      'SegmentedControl unnamed fields validate, reset, and leave their native form on unmount',
    ],
    [
      'segmented-control',
      'SegmentedControl preserves SSR radio nodes and form semantics under hydration',
    ],
    [
      'skeleton',
      'Skeleton SSR markup hydrates both existing roots without changing their geometry',
    ],
    [
      'slider',
      'Slider native SSR and hydration keep exact decimal submission, validation, and dynamic bounds',
    ],
    ['stepper', 'Stepper hydrates its list and adopts focus already placed on the server markup'],
    ['styles', 'Slider, Drawer and AppShell honor nested explicit direction without native :dir()'],
    [
      'table-scroll',
      'TableContainer measures the hydrated DOM and releases its tab stop on both axes',
    ],
    ['tabs', 'Tabs adopts live trigger and panel focus during browser hydration'],
    ['tabs', 'Tabs honors canceled panel focus replay while hydrating'],
    ['tag-interaction', 'Tag and TagGroup keep server-rendered native actions through hydration'],
    [
      'tags-input',
      'TagsInput SSR accepts early typing but holds submission until every editable field connects',
    ],
    [
      'textarea',
      'Textarea preserves edited and cleared drafts, selection and undo across SSR hydration',
    ],
    [
      'textarea',
      'Textarea hydrates a pristine default and reports the same user edit again after reset',
    ],
    [
      'textarea',
      'Textarea publishes the controlled value before its public ref can read a hydrated draft',
    ],
    ['toast', 'Toast hydrates inline content before an explicit host becomes available'],
    [
      'tooltip-description',
      'Tooltip preserves SSR names and restores missing author descriptions after hydration',
    ],
  ],
  // On Linux, a middle click on a control or an addressless link can trigger paste.
  clipboard: [
    [
      'binary-consumers',
      'Context menu offers document actions for selected text only when enabled',
    ],
    [
      'button',
      'Button pending actions preserve focus and reject click, keyboard, reset and implicit submit',
    ],
    [
      'button',
      'Button asChild removes the reachable URL during pending and keeps only owned focus',
    ],
    [
      'content-records',
      'CodeBlock writes exact source and keeps line numbers out of a partial native copy',
    ],
    [
      'form-field',
      'FormField Workbench exposes the shipped contract across its four tabs and copies JSX',
    ],
    [
      'hover-preview',
      'Hover previews keep a drag-out selection for copy and let Tab resume the document order',
    ],
    [
      'link',
      'Link delegates router events once and swaps to an addressless fallback with both refs attached',
    ],
    [
      'list',
      'List router delegation keeps native modified visits, new tabs and same-origin downloads',
    ],
    ['number-input', 'NumberInput press cadence and canceled contacts do not leak a release click'],
    [
      'pagination-workbench',
      'Pagination archive keeps both artboards across Copy Link, Bounds and history',
    ],
    [
      'tags-input',
      'TagsInput keeps native undo for retained pastes and publishes only the committed batch',
    ],
    [
      'tags-input',
      'TagsInput restores draft authority when a native paste changes loading in its first commit',
    ],
    ['typography', 'A wrapped Code literal preserves selection and clipboard text'],
    [
      'workbench-v3',
      'Usage Markdown links in component documentation preserve the fragment through Copy Link and history',
    ],
    [
      'workbench-v3',
      'Shipped disclosure compositions retain independent actions, drafts and the named diff',
    ],
  ],
  timing: [
    // Concurrent work amplifies the race between nested Popover focus return
    // and this immediate check. Revisit when the case waits for focus.
    ['dialog', 'Modal relinquishes Escape one native Select or Popover layer at a time'],
  ],
};
