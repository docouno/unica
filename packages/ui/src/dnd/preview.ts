import type { Column } from './types.js';

function copySurface(card: HTMLElement): HTMLElement {
  const copy = card.cloneNode(true) as HTMLElement;
  // The popover already accounts for the card's margins and relative sizing.
  Object.assign(copy.style, {
    margin: '0',
    inlineSize: '100%',
    blockSize: '100%',
    minInlineSize: '0',
    minBlockSize: '0',
    maxInlineSize: 'none',
    maxBlockSize: 'none',
  });
  // Stripping the popover attribute alone puts closed menus back into the card grid.
  for (const panel of copy.querySelectorAll('[popover]')) {
    panel.remove();
  }
  // A top-layer copy is still part of the original form and document.
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of [
      'id',
      'name',
      'form',
      'for',
      'autofocus',
      'popover',
      'popovertarget',
      'data-testid',
      'data-unica-board-card',
      'aria-controls',
      'aria-labelledby',
      'aria-describedby',
    ]) {
      node.removeAttribute(name);
    }
    if (node.matches('a,area')) {
      node.removeAttribute('href');
    }
    if (node.matches('button,input,textarea,select,fieldset')) {
      node.setAttribute('disabled', '');
    }
  }
  return copy;
}

interface Preview {
  isOpen(): boolean;
  boundsAt(y: number): { top: number; bottom: number };
  position(x: number, y: number): void;
  describe(
    column: Column | undefined,
    before: HTMLElement | null,
    manual: boolean,
    viewportTop: number,
  ): void;
  remove(): void;
}

export function createPreview(
  card: HTMLElement,
  source: Column,
  grab: { x: number; y: number },
): Preview | undefined {
  const doc = card.ownerDocument;
  const view = doc.defaultView!;
  const box = card.getBoundingClientRect();
  const copy = copySurface(card);
  const ghost = doc.createElement('div');
  const hint = doc.createElement('div');
  hint.className = 'unica-board-placement';
  ghost.className = 'unica-board-preview';
  const style = view.getComputedStyle(card);
  ghost.dir = style.direction;
  const language = card.closest('[lang]')?.getAttribute('lang');
  if (language) {
    ghost.lang = language;
  }
  ghost.popover = 'manual';
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  // Preserve fractional grid widths so text wraps at exactly the same word.
  ghost.style.width = style.width;
  ghost.style.height = style.height;
  ghost.append(copy);
  source.node.append(ghost);
  const isOpen = () => ghost.matches(':popover-open');
  try {
    ghost.showPopover();
  } catch {
    ghost.remove();
    return;
  }

  // The application can prevent opening through beforetoggle.
  if (!isOpen()) {
    ghost.remove();
    return;
  }

  // A fixed popover can start after a left-hand scrollbar in RTL. Its
  // effective zoom can also differ from the scaled board underneath it.
  const frame = ghost.getBoundingClientRect();
  const zoom = ghost.currentCSSZoom || 1;
  const scale = box.width / parseFloat(style.width);
  const stack = view.getComputedStyle(source.stack);
  const margin = parseFloat(style.marginBottom);
  const gap = (margin + parseFloat(stack.rowGap)) * scale;
  const padding = (margin + parseFloat(stack.paddingBottom)) * scale;
  copy.style.transform = 'scale(' + box.width / frame.width + ')';

  function boundsAt(y: number) {
    const top = y - grab.y;
    return { top, bottom: top + box.height };
  }

  function position(x: number, y: number) {
    const left = x - grab.x;
    const { top, bottom } = boundsAt(y);
    const dx = (left - frame.left) / zoom;
    const dy = (top - frame.top) / zoom;
    ghost.style.transform = `translate(${dx}px,${dy}px)`;
    if (hint.parentElement) {
      const { width, height } = hint.getBoundingClientRect();
      const above = top - height - 6;
      const preferred = above >= 6 ? above : bottom + 6;
      const right = frame.left + doc.documentElement.clientWidth;
      const hintLeft = Math.max(frame.left + 6, Math.min(left, right - width - 6));
      const hintTop = Math.max(6, Math.min(preferred, view.innerHeight - height - 6));
      hint.style.left = (hintLeft - left) / zoom + 'px';
      hint.style.top = (hintTop - top) / zoom + 'px';
    }
  }

  function describe(
    column: Column | undefined,
    before: HTMLElement | null,
    manual: boolean,
    viewportTop: number,
  ) {
    const reason = column?.node.dataset.unicaBoardDropDisabled;
    if (reason) {
      if (!hint.hasAttribute('data-unica-board-blocked') || hint.textContent !== reason) {
        hint.dataset.unicaBoardBlocked = '';
        hint.textContent = reason;
        ghost.append(hint);
      }
      return;
    }
    hint.removeAttribute('data-unica-board-blocked');
    if (manual && column) {
      const bottom = before
        ? before.getBoundingClientRect().top -
          gap -
          parseFloat(view.getComputedStyle(before).marginTop) * scale
        : column.stack.getBoundingClientRect().bottom - padding;
      if (bottom <= Math.max(viewportTop, column.heading.getBoundingClientRect().bottom)) {
        const peers = column.cards;
        const index = before ? peers.indexOf(before) : peers.length;
        const label = '↑ ' + column.heading.querySelector('.unica-board-column-name')?.textContent;
        const count = index + 1 + ' / ' + (peers.length + 1);
        if (!hint.firstElementChild || hint.textContent !== label + count) {
          const name = doc.createElement('span');
          name.textContent = label;
          hint.replaceChildren(name, count);
        }
        if (!hint.parentElement) {
          ghost.append(hint);
        }
        return;
      }
    }
    hint.remove();
  }
  return { isOpen, boundsAt, position, describe, remove: () => ghost.remove() };
}
