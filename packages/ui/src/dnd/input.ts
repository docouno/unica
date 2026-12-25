import { isInsideDisabledFieldset, observeControlPath } from '../core/forms/observeControlPath.js';

export function available(port: HTMLElement): boolean {
  return port.isConnected && !port.closest('[hidden],[inert]') && !isInsideDisabledFieldset(port);
}

// Passive rows can keep focus when a surrounding fieldset becomes disabled.
export function watchAvailability(
  port: HTMLElement,
  signal: AbortSignal,
  cancel: () => void,
): void {
  const stop = observeControlPath(port, () => {
    if (!available(port)) {
      cancel();
    }
  }, ['hidden', 'inert']);
  if (signal.aborted) {
    stop();
  } else {
    signal.addEventListener('abort', stop, { once: true });
  }
}

export function primary(event: PointerEvent): boolean {
  return (
    event.isPrimary &&
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

// Native scrolling is decided during the first touch moves. Register before
// contact but only consume a gesture once the stationary hold has won.
const held = new WeakSet<HTMLElement>();
export function listenTouch(port: HTMLElement, signal: AbortSignal): void {
  port.addEventListener(
    'touchmove',
    (event) => {
      if (held.has(port) && event.touches.length === 1 && event.cancelable) {
        event.preventDefault();
      }
    },
    { passive: false, signal },
  );
  port.addEventListener(
    'contextmenu',
    (event) => {
      if (held.has(port)) {
        event.preventDefault();
      }
    },
    { signal },
  );
}

interface PointerSession {
  port: HTMLElement;
  origin: PointerEvent;
  signal: AbortSignal;
  cancel: () => void;
  lift: () => void;
  move: (x: number, y: number) => void;
  release: (x: number, y: number) => void;
}

export function trackPointer({
  port,
  origin,
  signal,
  cancel,
  lift,
  move,
  release,
}: PointerSession): void {
  const view = port.ownerDocument.defaultView!;
  const { pointerId } = origin;
  const touch = origin.pointerType === 'touch';
  const options = { signal, capture: true };
  let captured = false;
  let moved = false;
  function capture() {
    if (signal.aborted || origin.defaultPrevented || !available(port)) {
      return cancel();
    }
    try {
      port.setPointerCapture(pointerId);
    } catch {
      return cancel();
    }
    captured = true;
    if (touch) {
      held.add(port);
    }
    lift();
  }
  const timer = touch ? view.setTimeout(capture, 380) : undefined;
  signal.addEventListener(
    'abort',
    () => {
      view.clearTimeout(timer);
      if (captured) {
        held.delete(port);
        if (port.hasPointerCapture(pointerId)) {
          port.releasePointerCapture(pointerId);
        }
        guardRelease(port, pointerId);
      }
    },
    { once: true },
  );
  view.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== pointerId) {
        return;
      }
      if (!(event.buttons & 1) || !available(port)) {
        return cancel();
      }
      const distance = Math.hypot(event.clientX - origin.clientX, event.clientY - origin.clientY);
      if (!captured && touch) {
        if (distance >= 8) {
          cancel();
        }
        return;
      }
      if (!moved && distance < 5) {
        return;
      }
      moved = true;
      if (!captured) {
        capture();
      }
      if (!signal.aborted) {
        move(event.clientX, event.clientY);
        event.preventDefault();
      }
    },
    options,
  );
  view.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerId !== pointerId) {
        return;
      }
      if (!moved || !captured || !port.hasPointerCapture(pointerId) || !available(port)) {
        return cancel();
      }
      release(event.clientX, event.clientY);
    },
    options,
  );
  view.addEventListener(
    'pointercancel',
    (event) => {
      if (event.pointerId === pointerId) {
        cancel();
      }
    },
    options,
  );
  view.addEventListener('pointerdown', cancel, options);
  port.addEventListener(
    'lostpointercapture',
    (event) => {
      if (event.target === port && event.pointerId === pointerId) {
        cancel();
      }
    },
    options,
  );
  view.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab' || event.key === 'Escape') {
        if (!captured) {
          // A pending press still generates a click when the button is
          // released. Do not let it immediately start another pickup.
          guardRelease(port, pointerId);
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
        }
        cancel();
      }
    },
    options,
  );
  view.addEventListener('blur', cancel, { signal });
}

// A pointer-generated click may arrive after an order change has detached the ref.
// Scope the guard to this press, leaving keyboard activation and the next press alone.
export function guardRelease(port: HTMLElement, pointerId: number): void {
  const events = new port.ownerDocument.defaultView!.AbortController();
  const options = { capture: true, signal: events.signal };
  const view = port.ownerDocument.defaultView!;
  view.addEventListener('pointerdown', () => events.abort(), options);
  view.addEventListener(
    'click',
    (event) => {
      if (
        !event.composedPath().includes(port) ||
        !event.detail ||
        ('pointerId' in event && event.pointerId !== pointerId && event.pointerId !== -1)
      ) {
        return;
      }
      events.abort();
      event.preventDefault();
      event.stopPropagation();
    },
    options,
  );
}

export function liveRegion(port: HTMLElement, signal: AbortSignal): (text: string) => void {
  const region = port.ownerDocument.createElement('span');
  region.className = 'unica-visually-hidden';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-atomic', 'true');
  port.after(region);
  signal.addEventListener('abort', () => region.remove(), { once: true });
  return (text) => {
    if (region.textContent !== text) {
      region.textContent = text;
    }
  };
}

// A confirmation press must not activate the newly focused button or link
// if the user holds the key through a controlled reorder.
export function guardConfirmation(port: HTMLElement, key: string): void {
  const view = port.ownerDocument.defaultView!;
  const events = new view.AbortController();
  const options = { capture: true, signal: events.signal };
  const clear = () => events.abort();
  port.addEventListener(
    'keydown',
    (event) => {
      if (!event.repeat || event.key !== key) {
        return clear();
      }
      event.preventDefault();
      event.stopPropagation();
    },
    options,
  );
  port.addEventListener('keyup', clear, options);
  port.addEventListener('pointerdown', clear, options);
}

export function horizontal(event: KeyboardEvent, port: HTMLElement): number {
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  return step && port.ownerDocument.defaultView!.getComputedStyle(port).direction === 'rtl'
    ? -step
    : step;
}

// A deferred acceptance can follow the same focus only until the next interaction.
export function onNextInteraction(
  port: HTMLElement,
  signal: AbortSignal,
  forget: (event: Event) => void,
): void {
  const view = port.ownerDocument.defaultView!;
  view.addEventListener('blur', forget, { signal });
  view.addEventListener(
    'keydown',
    (event) => {
      // Repeats belong to the confirmation press, including during latency.
      if (!event.repeat || (event.key !== 'Enter' && event.key !== ' ')) {
        forget(event);
      }
    },
    { capture: true, signal },
  );
  for (const event of ['pointerdown', 'focusin']) {
    view.addEventListener(event, forget, { capture: true, signal });
  }
}
