export const panelWidth = {
  kind: 'enum',
  label: 'Panel width',
  default: '300',
  choices: ['260', '300'],
} as const;

export const filterOwner = {
  kind: 'enum',
  label: 'Owner response',
  default: 'accept',
  choices: [
    { value: 'accept', label: 'Accept immediately' },
    { value: 'hold', label: 'Accept after a delay' },
    { value: 'reject', label: 'Keep current filters' },
  ],
} as const;

export const filterSidebarCaption =
  'Choose formats and stages, remove tags in the footer, or clear a section. Compare owner responses and both panel widths. Start with three active filters to try middle and final removal.';
