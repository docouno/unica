export function isPrimaryActivation(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

/** Whether following this link would navigate the document which owns the control. */
export function isSameContextClick(event: MouseEvent, anchor: HTMLAnchorElement): boolean {
  if (!isPrimaryActivation(event) || anchor.hasAttribute('download')) {
    return false;
  }
  const doc = anchor.ownerDocument;
  const target =
    anchor.getAttribute('target') ??
    doc.querySelector('base[target]')?.getAttribute('target') ??
    '';
  const view = doc.defaultView;
  switch (target.toLowerCase()) {
    case '':
    case '_self':
      return true;
    case '_top':
      return view !== null && view === view.top;
    case '_parent':
      return view !== null && view === view.parent;
    default:
      return (
        !target.startsWith('_') &&
        target === view?.name &&
        !anchor.relList.contains('noopener') &&
        !anchor.relList.contains('noreferrer')
      );
  }
}
