import {
  available,
  horizontal,
  guardConfirmation,
  guardRelease,
  listenTouch,
  liveRegion,
  onNextInteraction,
  primary,
  trackPointer,
  watchAvailability,
} from './input.js';
import { liftListRow, listPlacement } from './listPlacement.js';
import { destinations } from './destinations.js';
import type { Target, Zone } from './destinations.js';
import type { Model } from './useCollectionDrag.js';
import { getParentElementSafe } from '../core/dom.js';

const listControl = '[data-unica-drag-id]';
const treeRow = '[data-unica-tree-key]';

function edgeStep(point: number, start: number, end: number): number {
  return (Math.max(0, point - end + 36) - Math.max(0, start + 36 - point)) * 0.35;
}

function panTree(port: HTMLElement, bounds: DOMRect, x: number, row: HTMLElement | null) {
  const scale = bounds.width / port.offsetWidth || 1;
  const left = bounds.left + port.clientLeft * scale;
  const right = left + port.clientWidth * scale;
  const view = port.ownerDocument.defaultView!;
  let step = edgeStep(x, Math.max(0, left), Math.min(view.innerWidth, right));
  if (!step) {
    return;
  }
  // Expanding a folder can widen its subtree. Reveal the row under the
  // pointer, but do not pan past its edge to reveal a different row.
  if (row) {
    const rect = row.getBoundingClientRect();
    step =
      step > 0
        ? Math.min(step, Math.max(0, rect.right - right))
        : Math.max(step, Math.min(0, rect.left - left));
  }
  if (step) {
    port.scrollBy({ left: step / scale, behavior: 'instant' });
  }
}

function scrollOwner(port: HTMLElement): HTMLElement {
  const doc = port.ownerDocument;
  for (let node: HTMLElement | null = port; node; node = getParentElementSafe(node)) {
    if (
      node.scrollHeight > node.clientHeight &&
      /^(auto|scroll)$/.test(doc.defaultView!.getComputedStyle(node).overflowY)
    ) {
      return node;
    }
  }
  return doc.documentElement;
}

function rowFor(port: HTMLElement, node: Element, tree: boolean): HTMLElement | null {
  if (tree) {
    const row = node.closest<HTMLElement>(treeRow);
    return row?.closest('[role=tree]') === port ? row : null;
  }
  for (let el: Element | null = node; el && el !== port; el = el.parentElement) {
    if (el.parentElement === port && el.tagName === 'LI') {
      return el as HTMLElement;
    }
  }
  return null;
}
function keyFor(row: HTMLElement): string | undefined {
  return (
    row.dataset.unicaTreeKey ??
    row.dataset.unicaVirtualKey ??
    Array.from(row.querySelectorAll<HTMLElement>(listControl)).find(
      (handle) => handle.closest('li') === row,
    )?.dataset.unicaDragId
  );
}

// Keep the lifted row independent of target feedback and virtual unmounts.
// Copy only the decorative SVG and text slots into the top layer.
function treePreview(preview: HTMLElement, source: HTMLElement, label: string) {
  preview.classList.add('unica-tree-preview');
  preview.style.inlineSize = source.offsetWidth + 'px';
  const icon = source.querySelector(':scope > .unica-navigation-icon')?.cloneNode(true) as
    Element | undefined;
  if (icon) {
    icon.removeAttribute('id');
    for (const element of icon.querySelectorAll('[id]')) {
      element.removeAttribute('id');
    }
    preview.append(icon);
  }
  const name = source.ownerDocument.createElement('span');
  name.className = 'unica-navigation-label';
  name.dir = 'auto';
  name.textContent = label;
  preview.append(name);
  const count = source.querySelector(':scope > .unica-navigation-count');
  if (count) {
    preview.append(count.cloneNode(true));
  }
}

function trackRowPreview(
  preview: HTMLElement,
  box: DOMRect,
  origin: PointerEvent,
  slot?: HTMLElement,
) {
  const view = preview.ownerDocument.defaultView!;
  const frame = preview.getBoundingClientRect();
  const zoom = preview.currentCSSZoom || 1;
  const clamp = preview.classList.contains('unica-tree-preview');
  // Keep the original contact point even on a partially visible group.
  const grabX = ((origin.clientX - box.left) / box.width) * frame.width;
  const grabY = ((origin.clientY - box.top) / box.height) * frame.height;
  // The slot and the lifted surface share the same symmetric inset. Layout
  // spacing around a disclosure header must not trigger an early swap.
  const height = slot?.getBoundingClientRect().height ?? frame.height;
  const inset = (frame.height - height) / 2;
  function boundsAt(y: number) {
    const top = y - grabY + inset;
    return { top, bottom: top + height };
  }
  function position(x: number, y: number) {
    const left = clamp
      ? Math.max(0, Math.min(view.innerWidth - frame.width, x - grabX))
      : x - grabX;
    const top = clamp
      ? Math.max(0, Math.min(view.innerHeight - frame.height, y - grabY))
      : y - grabY;
    preview.style.transform = `translate(${(left - frame.left) / zoom}px, ${(top - frame.top) / zoom}px)`;
  }
  return { position, boundsAt };
}

export function attach(
  port: HTMLElement,
  read: () => Model | undefined,
  publish: (id: string | null, opened: readonly string[]) => void,
): { validate: () => void; dispose: () => void } {
  const doc = port.ownerDocument;
  const view = doc.defaultView!;
  const events = new view.AbortController();
  const { signal } = events;
  // Keep the nested list as the sole child of its disclosure details.
  const host = port.parentElement?.matches('.unica-record-frame-details')
    ? port.parentElement
    : port;
  const announce = liveRegion(host, signal);
  listenTouch(port, signal);
  // During a keyed reorder React may restore focus on the very same button.
  // Ignore that focusin, but abandon a delayed request on real departure.
  let returning: HTMLElement | undefined;
  let follow: { source: HTMLElement; expanding: boolean; restore: () => void } | undefined;
  onNextInteraction(port, signal, (event) => {
    if (event.type === 'focusin' && follow) {
      // Roving focus can recover to a neighbour for the commit in which
      // an accepted subtree is still hidden by its new parent.
      if (
        event.target === follow.source ||
        (follow.expanding && !follow.source.isConnected && port.contains(event.target as Node))
      ) {
        return;
      }
    }
    follow = undefined;
  });
  let active: { cancel: () => void; validate: () => void } | undefined;

  function begin(id: string, source: HTMLElement, origin?: PointerEvent) {
    const initial = read();
    if (!initial || !available(port) || !initial.allowed(id) || active) {
      return;
    }
    const { tree, manual, rows } = initial;
    const choices = destinations(rows, id, manual, tree);
    if (!choices) {
      return;
    }
    // The row may scroll before the pointer crosses the drag threshold.
    const sourceRow = tree ? source : source.closest('li')!;
    const sourceBox = origin ? sourceRow.getBoundingClientRect() : undefined;
    const { resolve, siblings } = choices;
    let byId = choices.byId;
    const session = new view.AbortController();
    const capture = { capture: true, signal: session.signal };
    let opened: string[] = [];
    let target: Target | undefined;
    let resting = false;
    let marked: HTMLElement | undefined;
    let pointed: HTMLElement | null = null;
    const placement = tree ? undefined : listPlacement(port, sourceRow, session.signal);
    const unavailable = doc.createElement('span');
    unavailable.className = 'unica-drag-unavailable';
    unavailable.setAttribute('aria-hidden', 'true');
    unavailable.textContent = 'Unavailable';
    let preview: HTMLElement | undefined;
    let tracking: ReturnType<typeof trackRowPreview> | undefined;
    let destinationPress: number | undefined;
    let lifted = false;
    let frame = 0;
    let timer = 0;
    let gap = choices.initial;
    let cursor = id as string | null;
    let x = 0;
    let y = 0;
    let owner: HTMLElement | undefined;
    let hover = false;
    let moving = false;
    let model = initial;
    const mounted = new view.MutationObserver(() => {
      owner = undefined;
      if (lifted && (target || placement)) {
        paint();
      }
    });
    mounted.observe(port, { subtree: true, childList: true });
    session.signal.addEventListener('abort', () => mounted.disconnect(), { once: true });

    function valid() {
      const next = read();
      if (
        !next ||
        (preview && !preview.matches(':popover-open')) ||
        !available(port) ||
        !next.allowed(id) ||
        next.manual !== manual ||
        !next.visible.includes(id)
      ) {
        return false;
      }
      if (next.rows !== model.rows) {
        if (
          next.rows.length !== rows.length ||
          next.rows.some((row, i) => {
            const old = rows[i]!;
            return (
              row.id !== old.id ||
              row.parentId !== old.parentId ||
              row.disabled !== old.disabled ||
              row.branch !== old.branch
            );
          })
        ) {
          return false;
        }
        byId = new Map(next.rows.map((row) => [row.id, row]));
      }
      model = next;
      return !target?.id || next.visible.includes(target.id);
    }

    function proposal() {
      const move = target && resolve(target);
      return move && model.permitted(move) ? move : undefined;
    }
    function end(commit = false) {
      if (session.signal.aborted) {
        return;
      }
      const move = commit && valid() ? proposal() : undefined;
      if (destinationPress !== undefined) {
        guardRelease(port, destinationPress);
      }
      session.abort();
      view.clearTimeout(timer);
      view.cancelAnimationFrame(frame);
      active = undefined;
      if (!lifted) {
        return;
      }
      marked?.removeAttribute('data-unica-drag-zone');
      source.removeAttribute('data-unica-drag-source');
      unavailable.remove();
      if (tree) {
        preview?.remove();
      }
      publish(null, []);
      announce(move ? '' : 'Move cancelled.');
      if (!origin && doc.activeElement === source) {
        if (opened.length) {
          returning = source;
        } else {
          model.reveal(id);
        }
        if (!opened.length && source.isConnected) {
          source.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      }
      if (!move) {
        return;
      }
      const restoreFocus = !origin && doc.activeElement === source;
      if (restoreFocus || (tree && move.parentId !== null)) {
        let retried = false;
        follow = {
          source,
          expanding: false,
          restore: () => {
            const latest = read();
            if (!latest || !latest.rows.some((row) => row.id === id)) {
              follow = undefined;
              return;
            }
            const group = latest.rows.filter((row) => row.parentId === move.parentId);
            const index = group.findIndex((row) => row.id === id);
            if (index < 0 || (manual && (group[index + 1]?.id ?? null) !== move.beforeId)) {
              return;
            }
            // Persist disclosure only after the owner has accepted the move.
            // A controlled owner may defer or decline the expansion request.
            if (tree && !latest.visible.includes(id)) {
              if (follow && !follow.expanding) {
                follow.expanding = true;
                const path: string[] = [];
                const parents = new Map(latest.rows.map((row) => [row.id, row.parentId]));
                for (let key = move.parentId; key !== null; key = parents.get(key) ?? null) {
                  if (!latest.expanded.has(key)) {
                    path.unshift(key);
                  }
                }
                if (path.length) {
                  latest.expand(path);
                }
              }
              return;
            }
            if (!restoreFocus) {
              follow = undefined;
              return;
            }
            latest.reveal(id);
            // The product may have remounted the grip or moved a subtree.
            const match = Array.from(
              port.querySelectorAll<HTMLElement>(tree ? treeRow : listControl),
            ).find(
              (el) =>
                (tree ? el.dataset.unicaTreeKey : el.dataset.unicaDragId) === id &&
                rowFor(port, el, tree) &&
                (tree || el.closest('li')?.parentElement === port),
            );
            if (!match && !retried && follow) {
              // Revealing a distant sibling can mount it in the next commit.
              retried = true;
              const pending = follow;
              view.requestAnimationFrame(() => {
                if (!signal.aborted && follow === pending) {
                  pending.restore();
                }
              });
              return;
            }
            follow = undefined;
            match?.focus({ preventScroll: true });
            match?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
          },
        };
      }
      model.submit(move);
    }
    function cancel() {
      end();
    }
    function paint() {
      const row =
        target?.id === null
          ? port
          : target
            ? Array.from(port.querySelectorAll<HTMLElement>(tree ? treeRow : ':scope > li')).find(
                (node) => keyFor(node) === target?.id,
              )
            : undefined;
      const allowed = !!proposal();
      const node =
        allowed && target?.zone === 'after' && tree
          ? (row?.closest<HTMLElement>('.unica-tree-node') ?? undefined)
          : row;
      if (marked !== node) {
        marked?.removeAttribute('data-unica-drag-zone');
      }
      marked = node;
      placement?.project(allowed ? marked : undefined, target?.zone === 'after');
      if (marked) {
        if (target && allowed) {
          unavailable.remove();
          marked.dataset.unicaDragZone = target.zone;
          return;
        }
        if (target && !origin) {
          marked.dataset.unicaDragZone = 'unavailable';
          if (unavailable.parentElement !== marked) {
            marked.append(unavailable);
            if (!hover) {
              unavailable.scrollIntoView({
                block: 'nearest',
                inline: 'nearest',
                behavior: 'instant',
              });
            }
          }
          return;
        }
        marked.removeAttribute('data-unica-drag-zone');
      }
      unavailable.remove();
    }
    function updatePreview(allowed: boolean) {
      preview?.toggleAttribute('data-unica-drag-blocked', !allowed);
    }
    function feedback() {
      paint();
      if (!target) {
        if (resting) {
          announce('Original position.');
        }
        updatePreview(true);
        return;
      }
      const row = target.id === null ? undefined : byId.get(target.id);
      const position = row
        ? ', row ' + (model.visible.indexOf(row.id) + 1) + ' of ' + model.visible.length
        : '';
      const description = target.zone + ' ' + (row?.label ?? 'Root') + position;
      const allowed = proposal() !== undefined;
      announce(allowed ? description : 'Unavailable, ' + description);
      updatePreview(allowed);
    }
    function choose(next?: Target) {
      if (next?.id === target?.id && next?.zone === target?.zone) {
        return;
      }
      view.clearTimeout(timer);
      target = next;
      // Pointer hover and keyboard navigation share the same logical cursor.
      if (hover) {
        cursor = next ? next.id : id;
        if (!tree) {
          const index = next?.id ? (choices!.slot(next.id) ?? -1) : -1;
          gap = index < 0 ? choices!.initial : index + (next?.zone === 'after' ? 1 : 0);
        }
      }
      resting = !next;
      feedback();
      if (!next) {
        return;
      }
      const row = next.id === null ? undefined : byId.get(next.id);
      if (next.zone === 'inside' && row?.branch && !row.disabled && !model.expanded.has(row.id)) {
        let parent: string | null = row.id;
        while (parent !== null) {
          if (parent === id) {
            return;
          }
          parent = byId.get(parent)!.parentId;
        }
        timer = view.setTimeout(() => {
          if (valid() && !model.expanded.has(row.id)) {
            opened = [...opened, row.id];
            publish(id, opened);
          }
        }, 380);
      }
    }
    function locate(left: number, top: number) {
      const hit = (port.getRootNode() as Document | ShadowRoot).elementFromPoint(left, top);
      if (placement) {
        const match =
          hit && port.contains(hit) ? placement.hit(tracking?.boundsAt(top) ?? top) : undefined;
        const key = match && keyFor(match.row);
        return match && key
          ? choose({ id: key, zone: match.after ? 'after' : 'before' })
          : choose();
      }
      const row = hit && rowFor(port, hit, tree);
      pointed = row;
      if (!row) {
        if (!hit || !port.contains(hit)) {
          return choose();
        }
        // Empty branch bodies and the indentation beside their children
        // belong to that folder. Only the space below all rows is the root.
        const node = hit.closest('.unica-tree-node');
        const branch = node?.querySelector<HTMLElement>(':scope > [aria-expanded]');
        if (branch) {
          return choose({ id: keyFor(branch)!, zone: 'inside' });
        }
        const plane = port.querySelector(':scope > .unica-tree-plane');
        const last = plane ?? port.querySelector(':scope > .unica-tree-node:last-of-type');
        return last && top >= last.getBoundingClientRect().bottom
          ? choose({ id: null, zone: 'inside' })
          : choose();
      }
      const key = keyFor(row);
      if (!key) {
        return choose();
      }
      if (!manual) {
        const item = byId.get(key);
        if (!item || item.disabled) {
          return choose();
        }
        return choose({ id: item.branch ? key : item.parentId, zone: 'inside' });
      }
      const rect = row.getBoundingClientRect();
      const ratio = (top - rect.top) / rect.height;
      const inside = byId.get(key)?.branch && ratio >= 0.25 && ratio <= 0.75;
      choose({ id: key, zone: inside ? 'inside' : ratio < 0.5 ? 'before' : 'after' });
    }
    function tick() {
      if (!valid()) {
        return cancel();
      }
      if (moving) {
        owner ??= scrollOwner(port);
        const box = owner.getBoundingClientRect();
        const top = Math.max(0, box.top);
        const bottom = Math.min(view.innerHeight, box.bottom);
        const bounds = port.getBoundingClientRect();
        if (x >= bounds.left && x <= bounds.right && y >= top && y <= bottom) {
          const step = edgeStep(y, top, bottom);
          if (step) {
            owner.scrollBy({ top: step, behavior: 'instant' });
          }
          // A narrow tree owns its inline overflow even when the page scrolls vertically.
          if (
            tree &&
            y >= bounds.top &&
            y <= bounds.bottom &&
            port.scrollWidth > port.clientWidth
          ) {
            panTree(port, bounds, x, pointed);
          }
        }
        locate(x, y);
      } else if (hover) {
        // Fonts, images and expanding rows can move underneath a stationary
        // pointer even without a scroll event or a child list mutation.
        locate(x, y);
      }
      frame = view.requestAnimationFrame(tick);
    }
    function key(event: KeyboardEvent) {
      if (event.key === 'Tab') {
        return cancel();
      }
      if (event.isComposing || event.altKey || event.metaKey || event.ctrlKey) {
        return;
      }
      const dx = horizontal(event, port);
      const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
      if (!dx && !dy && !['Escape', 'Enter', ' '].includes(event.key)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (hover) {
        view.cancelAnimationFrame(frame);
        hover = false;
      }
      if (!valid() || event.key === 'Escape') {
        return cancel();
      }
      if (!dx && !dy) {
        if (!event.repeat) {
          guardConfirmation(port, event.key);
          end(true);
        }
        return;
      }
      if (!tree) {
        if (!dy) {
          return;
        }
        gap = Math.max(0, Math.min(siblings.length, gap + dy));
        if (gap === choices!.initial) {
          choose();
          model.reveal(id);
          source.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
          return;
        }
        const before = gap < choices!.initial;
        const peer = siblings[before ? gap : gap - 1]!;
        choose({ id: peer, zone: before ? 'before' : 'after' });
      } else {
        const index = cursor === null ? -1 : model.visible.indexOf(cursor);
        cursor =
          model.visible[Math.max(-1, Math.min(model.visible.length - 1, index + dy))] ?? null;
        const branch = cursor === null || byId.get(cursor)?.branch;
        const zones: Zone[] =
          !manual || cursor === null
            ? ['inside']
            : branch
              ? ['before', 'inside', 'after']
              : ['before', 'after'];
        const current = target?.zone ?? (branch ? 'inside' : 'before');
        const i = zones.includes(current) ? zones.indexOf(current) : 0;
        choose({ id: cursor, zone: zones[(i + dx + zones.length) % zones.length]! });
      }
      if (target?.id === null) {
        port.scrollTop = 0;
        port.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      } else if (target?.id) {
        model.reveal(target.id);
        // Until the destination mounts, the slot is still at the source.
        // Scrolling to it would undo the virtualizer's reveal.
        if (!marked) {
          return;
        }
        const header = marked.matches('.unica-tree-node')
          ? marked.querySelector<HTMLElement>('.unica-tree-item')
          : marked;
        (unavailable.isConnected ? unavailable : (placement?.slot ?? header))?.scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
          behavior: 'instant',
        });
      }
    }
    function lift() {
      if (!valid()) {
        return cancel();
      }
      lifted = true;
      source.dataset.unicaDragSource = '';
      publish(id, opened);
      announce(
        'Picked up ' +
          byId.get(id)!.label +
          '. Use arrows to move, Enter to place, Escape to cancel.',
      );
      placement?.start(() => {
        if (marked && target && proposal()) {
          placement.project(marked, target.zone === 'after');
          if (!origin && !hover) {
            placement.slot.scrollIntoView({
              block: 'nearest',
              inline: 'nearest',
              behavior: 'instant',
            });
          }
        }
      });
      if (origin && sourceBox) {
        if (!placement) {
          preview = doc.createElement('div');
          preview.className = 'unica-drag-preview';
          treePreview(preview, source, byId.get(id)!.label);
          preview.inert = true;
          preview.setAttribute('aria-hidden', 'true');
          host.after(preview);
        } else {
          preview = liftListRow(sourceRow, sourceBox, session.signal);
          // The pressed header can still have focus. A synthesized click
          // must not follow its link or toggle its panel during a drag.
          source.addEventListener(
            'click',
            (event) => {
              event.preventDefault();
              event.stopPropagation();
            },
            capture,
          );
        }
        preview.popover = 'manual';
        try {
          preview.showPopover();
        } catch {
          return cancel();
        }
        tracking = trackRowPreview(preview, sourceBox, origin, placement?.slot);
        position(origin.clientX, origin.clientY);
        frame = view.requestAnimationFrame(tick);
      } else {
        view.addEventListener('keydown', key, capture);
        view.addEventListener(
          'pointermove',
          (event) => {
            if (event.pointerType !== 'touch' && event.isPrimary && valid()) {
              if (!hover) {
                hover = true;
                frame = view.requestAnimationFrame(tick);
              }
              position(event.clientX, event.clientY);
              locate(x, y);
            }
          },
          capture,
        );
        view.addEventListener('blur', cancel, { signal: session.signal });
        view.addEventListener(
          'focusin',
          (event) => {
            if (!source.contains(event.target as Node)) {
              cancel();
            }
          },
          capture,
        );
        view.addEventListener(
          'pointerdown',
          (event) => {
            if (port.contains(event.target as Node)) {
              destinationPress = event.pointerId;
              event.preventDefault();
            } else {
              cancel();
            }
          },
          capture,
        );
        view.addEventListener(
          'click',
          (event) => {
            destinationPress = undefined;
            if (!port.contains(event.target as Node)) {
              return cancel();
            }
            event.preventDefault();
            event.stopPropagation();
            locate(event.clientX, event.clientY);
            end(true);
          },
          capture,
        );
      }
    }
    function position(left: number, top: number) {
      x = left;
      y = top;
      tracking?.position(left, top);
    }
    active = {
      cancel,
      validate: () => {
        if (!valid()) {
          cancel();
        } else if (lifted) {
          feedback();
        }
      },
    };
    watchAvailability(port, session.signal, cancel);
    if (origin) {
      trackPointer({
        port,
        origin,
        signal: session.signal,
        cancel,
        lift,
        move: (left, top) => {
          moving = true;
          position(left, top);
          locate(left, top);
        },
        release: (left, top) => {
          locate(left, top);
          end(true);
        },
      });
    } else {
      lift();
    }
  }

  function handle(event: Event) {
    const element = event.target as Element;
    const model = read();
    if (!model || active || event.defaultPrevented) {
      return;
    }
    const tree = model.tree;
    const row = rowFor(port, element, tree);
    if (
      !row ||
      !available(port) ||
      (!tree && !row.querySelector(':scope > .unica-list-item-layout'))
    ) {
      return;
    }
    if (tree) {
      // A tap on the disclosure still toggles. A drag can start anywhere on the row.
      const id = row.dataset.unicaTreeKey;
      if (
        event.type === 'pointerdown' &&
        id &&
        row.hasAttribute('data-unica-tree-movable') &&
        primary(event as PointerEvent)
      ) {
        begin(id, row, event as PointerEvent);
      }
      return;
    }
    let source = element.closest<HTMLElement>(listControl);
    if (
      !source &&
      row.hasAttribute('data-unica-virtual-key') &&
      (event.type === 'pointerdown' || view.matchMedia?.('(hover: none)').matches)
    ) {
      // Only a passive record body can stand in for its button. A surrounding
      // tab panel or focusable scroll owner does not make the record interactive.
      const content = row.querySelector(
        ':scope > .unica-list-item-layout > .unica-list-item-content:not(.unica-list-item-action)',
      );
      const action = element.closest(
        'a,button,input,textarea,select,label,[contenteditable],[tabindex],[role=button]',
      );
      if (
        content &&
        (content.contains(element) || element === content.parentElement) &&
        element.closest('li') === row &&
        !row.contains(action)
      ) {
        source = row.querySelector<HTMLElement>(
          ':scope > .unica-list-item-layout > ' + listControl,
        );
      }
    }
    const id = source?.dataset.unicaDragId;
    if (
      !source ||
      !id ||
      source.closest('li') !== row ||
      source.matches(':disabled,[hidden]') ||
      !model.allowed(id)
    ) {
      return;
    }
    if (event.type === 'pointerdown') {
      if (primary(event as PointerEvent)) {
        begin(id, source, event as PointerEvent);
      }
    } else if (source.matches('.unica-drag-handle')) {
      event.preventDefault();
      event.stopPropagation();
      source.focus({ preventScroll: true });
      begin(id, source);
    }
  }
  port.addEventListener('pointerdown', handle, { signal });
  port.addEventListener('click', handle, { capture: true, signal });
  port.addEventListener(
    'keydown',
    (event) => {
      if (
        active ||
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }
      const element = event.target as HTMLElement;
      const tree = read()?.tree;
      if (
        tree || !element.matches('.unica-drag-handle')
          ? !event.ctrlKey || event.key !== ' ' || !element.matches(tree ? treeRow : listControl)
          : event.ctrlKey || ![' ', 'Enter'].includes(event.key) || !element.matches(listControl)
      ) {
        return;
      }
      if (!tree && element.closest('li')?.parentElement !== port) {
        return;
      }
      const id = tree ? element.dataset.unicaTreeKey : element.dataset.unicaDragId;
      if (!id || !read()?.allowed(id) || element.matches('[aria-disabled=true],:disabled')) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        begin(id, element);
      }
    },
    { capture: true, signal },
  );
  return {
    validate: () => {
      active?.validate();
      // React has now removed temporary branches. The previous scroll
      // anchor may have been inside one of them.
      if (returning) {
        const source = returning;
        returning = undefined;
        if (doc.activeElement === source) {
          source.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      }
      follow?.restore();
    },
    dispose: () => {
      events.abort();
      active?.cancel();
    },
  };
}
