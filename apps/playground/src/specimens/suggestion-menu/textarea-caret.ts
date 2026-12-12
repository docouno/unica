export function textareaCaret(
  editor: HTMLTextAreaElement,
  mirror: HTMLElement,
): DOMRectReadOnly | null {
  if (editor.selectionStart !== editor.selectionEnd) {
    return null;
  }

  const style = getComputedStyle(editor);
  const properties = [
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'font-kerning',
    'font-feature-settings',
    'line-height',
    'letter-spacing',
    'word-spacing',
    'tab-size',
    'direction',
    'text-align',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
  ];
  for (const property of properties) {
    mirror.style.setProperty(property, style.getPropertyValue(property));
  }
  mirror.style.width = `${editor.clientWidth}px`;

  const { ownerDocument, value, selectionEnd } = editor;
  const tail = ownerDocument.createElement('span');
  const remainder = value.slice(selectionEnd);
  // A collapsed range just before a line break can have zero height.
  tail.textContent = !remainder || remainder.startsWith('\n') ? '\u200b' + remainder : remainder;
  mirror.replaceChildren(value.slice(0, selectionEnd), tail);

  const range = ownerDocument.createRange();
  range.setStart(tail.firstChild!, 0);
  range.collapse(true);
  const caret = range.getBoundingClientRect();
  const bounds = mirror.getBoundingClientRect();
  const field = editor.getBoundingClientRect();
  const scale = field.width / editor.offsetWidth || 1;
  const left = field.left + editor.clientLeft * scale;
  const top = field.top + editor.clientTop * scale;
  const x = left + caret.left - bounds.left - editor.scrollLeft * scale;
  const y = top + caret.top - bounds.top - editor.scrollTop * scale;
  if (
    !caret.height ||
    x < left - 1 ||
    x > left + editor.clientWidth * scale + 1 ||
    y + caret.height <= top ||
    y >= top + editor.clientHeight * scale
  ) {
    return null;
  }
  return new DOMRect(x, y, 0, caret.height);
}
