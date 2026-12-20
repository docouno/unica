import type { Column } from './types.js';

function copySurface(card: HTMLElement): HTMLElement {
  const copy = card.cloneNode(true) as HTMLElement;
  // A top-layer copy is still part of the original form and document.
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of [
      'id',
      'name',
      'form',
      'href',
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
    if (node.matches('button,input,textarea,select,fieldset')) {
      node.setAttribute('disabled', '');
    }
  }
  return copy;
}

interface Preview {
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
  port: HTMLElement,
  origin: PointerEvent,
): Preview | undefined {
  const doc = port.ownerDocument;
  const view = doc.defaultView!;
  const box = card.getBoundingClientRect();
  const copy = copySurface(card);
  const ghost = doc.createElement('div');
  const hint = doc.createElement('div');
  hint.className = 'unica-board-placement';
  ghost.className = 'unica-board-preview';
  ghost.dir = view.getComputedStyle(card).direction;
  const language = card.closest('[lang]')?.getAttribute('lang');
  if (language) {
    ghost.lang = language;
  }
  ghost.popover = 'manual';
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.width = card.offsetWidth + 'px';
  ghost.style.height = card.offsetHeight + 'px';
  copy.style.transform = 'scale(' + box.width / card.offsetWidth + ')';
  ghost.append(copy);
  port.parentElement!.append(ghost);
  try {
    ghost.showPopover();
  } catch {
    ghost.remove();
    return;
  }

  function position(x: number, y: number) {
    const left = box.left + x - origin.clientX;
    const top = box.top + y - origin.clientY;
    ghost.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    if (hint.parentElement) {
      const above = top - hint.offsetHeight - 6;
      const preferred = above >= 6 ? above : top + box.height + 6;
      hint.style.left =
        Math.max(6, Math.min(left, view.innerWidth - hint.offsetWidth - 6)) - left + 'px';
      hint.style.top =
        Math.max(6, Math.min(preferred, view.innerHeight - hint.offsetHeight - 6)) - top + 'px';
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
        ? before.getBoundingClientRect().top
        : column.stack.getBoundingClientRect().bottom;
      if (bottom <= Math.max(viewportTop, column.heading.getBoundingClientRect().bottom)) {
        const peers = column.cards.filter((item) => item !== card);
        const index = before ? peers.indexOf(before) : peers.length;
        const label = '↑ ' + column.heading.querySelector('.unica-board-column-name')?.textContent;
        const count = index + 1 + ' / ' + (peers.length + 1);
        if (!hint.firstElementChild || hint.textContent !== label + count) {
          const name = doc.createElement('span');
          name.textContent = label;
          hint.replaceChildren(name, count);
          ghost.append(hint);
        }
        return;
      }
    }
    hint.remove();
  }
  return { position, describe, remove: () => ghost.remove() };
}
