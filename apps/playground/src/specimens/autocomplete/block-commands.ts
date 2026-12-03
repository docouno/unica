import {
  ChatCenteredTextIcon,
  CodeBlockIcon,
  ImageSquareIcon,
  LinkSimpleIcon,
  TableIcon,
} from '@phosphor-icons/react';

export const blocks = [
  {
    label: 'Text',
    options: [
      {
        value: 'callout',
        label: 'Callout',
        description: 'Highlight a note, decision, or warning.',
        insertText: '/callout',
        shortcut: '/callout',
        iconLeft: ChatCenteredTextIcon,
      },
      {
        value: 'code',
        label: 'Code block',
        description: 'Keep spacing and syntax in a code example.',
        insertText: '/code',
        shortcut: '/code',
        iconLeft: CodeBlockIcon,
      },
    ],
  },
  {
    label: 'Data and media',
    options: [
      {
        value: 'table',
        label: 'Table',
        description: 'Organize structured information in rows and columns.',
        insertText: '/table',
        shortcut: '/table',
        iconLeft: TableIcon,
      },
      {
        value: 'link',
        label: 'Link preview',
        description: 'Reference a page without leaving the draft.',
        insertText: '/link',
        shortcut: '/link',
        iconLeft: LinkSimpleIcon,
      },
      {
        value: 'gallery',
        label: 'Image gallery',
        description: 'Available in shared workspaces.',
        insertText: '/gallery',
        shortcut: '/gallery',
        iconLeft: ImageSquareIcon,
        disabled: true,
      },
    ],
  },
];
