export function normalizeEditorText(value: string): string {
  return value.replaceAll(/[\r\n]/g, '');
}
