import { devWarningsEnabled } from '../devWarningsEnabled.js';
import {
  getComposedParentElement,
  getComputedStyleSafe,
  isInertElement,
  querySelectorAllSafe,
} from '../dom.js';
import {
  OVERLAY_RUNTIME_KEY,
  deleteFallbackOverlayRuntime,
  resolveOverlayRuntime,
  setFallbackOverlayRuntime,
} from '../overlay-protocol.js';
import type { OverlayRuntimeProtocol } from '../overlay-protocol.js';
import { PACKAGE_VERSION } from '../version.js';
import {
  addListener,
  bindPopoverInvoker,
  blurElement,
  closeDialog,
  composedAncestors,
  composedContains,
  deepFocus,
  dispatchTargetEvent,
  documentBodyOf,
  elementFromTarget,
  focusElement,
  getElementInert,
  getElementPopover,
  hasHiddenAncestor,
  hasShadowRoot,
  hideElementPopover,
  isConnectedNode,
  isDialogOpen,
  isElement,
  liveViewOf,
  lockDocumentScroll,
  matchesSelector,
  ownerDocumentOf,
  parentNodeOf,
  removeListener,
  setElementInert,
  setElementPopover,
  setPopoverInvokerTarget,
  showDialogModal,
  showElementPopover,
} from './dom.js';

export type DismissReason = 'trigger' | 'escape' | 'cancel' | 'native' | 'lost';
type Phase = 'closed' | 'opening' | 'open' | 'exiting';

export interface CloseOptions {
  readonly returnFocus?: boolean | undefined;
}

export interface OverlayUpdate {
  readonly trigger?: HTMLElement | null | undefined;
  readonly passive?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean, reason: DismissReason) => void) | undefined;
}

export interface OverlayOptions {
  readonly element: HTMLElement;
  readonly trigger?: HTMLElement | null | undefined;
  readonly onOpenChange: (open: boolean, reason: DismissReason) => void;
  readonly resolveFocusTrigger?:
    ((restore: (target: HTMLElement | null) => void) => void) | undefined;
}

export type Registration =
  | (OverlayOptions & {
      readonly kind: 'auto';
      readonly activation?: 'component' | undefined;
      readonly onDismissStart?:
        ((reason: DismissReason, pointerTarget: Element | null) => void) | undefined;
    })
  | (OverlayOptions & {
      readonly kind: 'manual';
      readonly passive?: boolean | undefined;
      readonly returnFocus?: boolean | undefined;
    })
  | (OverlayOptions & {
      readonly kind: 'modal';
      readonly element: HTMLDialogElement;
      readonly prepareInitialFocus?: (() => (() => void) | undefined) | undefined;
      readonly getReturnFocus?: (() => HTMLElement | null) | undefined;
    });

export interface OverlayHandle {
  isOpen: () => boolean;
  hasLostNativeOpen: () => boolean;
  update: (patch: OverlayUpdate) => void;
  setTrigger: (trigger: HTMLElement | null, originPath?: readonly Element[]) => void;
  setOpen: (open: boolean, options?: CloseOptions) => void;
  requestOpen: () => void;
  beginExit: () => void;
  finishExit: (options?: CloseOptions) => void;
  dispose: () => void;
}

const RUNTIME_PROTOCOL = 1;
const MAX_SYNC_PASSES = 64;
const SUPPRESS_CLICK_TIMEOUT_MS = 500;
const versionsKey = Symbol.for('@docouno/unica/OverlayRuntimeVersions');
const triggerRegistryKey = Symbol.for(`@docouno/unica/OverlayTriggerRegistry@${RUNTIME_PROTOCOL}`);
const modalChange = `@docouno/unica/modalchange@${RUNTIME_PROTOCOL}`;

type Realm = Window & typeof globalThis;

interface TriggerEntry {
  readonly triggerPathIndex: (path: readonly EventTarget[]) => number;
  readonly handleTriggerClick: (event: MouseEvent) => void;
}

interface TriggerRegistry {
  readonly protocol: 1;
  readonly entries: Set<TriggerEntry>;
  readonly add: (entry: TriggerEntry) => void;
  readonly delete: (entry: TriggerEntry) => void;
  readonly dispose: () => void;
}

const joinedRuntimes = new WeakSet<OverlayRuntimeProtocol>();
const fallbackTriggerRegistries = new WeakMap<Document, TriggerRegistry>();
const foreignEscapes = new WeakMap<KeyboardEvent, 'manual' | 'other'>();

function isVersionSet(value: unknown): value is Set<string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'add' in value &&
    typeof (value as Set<string>).add === 'function' &&
    'delete' in value &&
    typeof (value as Set<string>).delete === 'function' &&
    'has' in value &&
    typeof (value as Set<string>).has === 'function'
  );
}

function isTriggerRegistryLike(value: unknown): value is TriggerRegistry {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const entries: unknown = Reflect.get(value, 'entries');
  return (
    Reflect.get(value, 'protocol') === 1 &&
    typeof entries === 'object' &&
    entries !== null &&
    typeof Reflect.get(entries, 'size') === 'number' &&
    typeof Reflect.get(entries, Symbol.iterator) === 'function' &&
    typeof Reflect.get(value, 'add') === 'function' &&
    typeof Reflect.get(value, 'delete') === 'function' &&
    typeof Reflect.get(value, 'dispose') === 'function'
  );
}

function resolveTriggerRegistry(document: Document): TriggerRegistry | undefined {
  try {
    const candidate: unknown = Reflect.get(document, triggerRegistryKey);
    if (isTriggerRegistryLike(candidate)) {
      return candidate;
    }
  } catch {
    // Fall back when the document host forbids symbol lookup.
  }
  return fallbackTriggerRegistries.get(document);
}

function createTriggerRegistry(document: Document): TriggerRegistry {
  const entries = new Set<TriggerEntry>();
  let disposed = false;

  const onDocumentClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || !entries.size) {
      return;
    }
    const path = event.composedPath();
    let nearest: TriggerEntry | undefined;
    let nearestIndex = Number.POSITIVE_INFINITY;
    for (const entry of entries) {
      const index = entry.triggerPathIndex(path);
      if (index >= 0 && index < nearestIndex) {
        nearest = entry;
        nearestIndex = index;
      }
    }
    nearest?.handleTriggerClick(event);
  };

  addListener(document, 'click', onDocumentClick);

  const registry: TriggerRegistry = {
    protocol: 1,
    entries,
    add(entry) {
      if (!disposed) {
        entries.add(entry);
      }
    },
    delete(entry) {
      entries.delete(entry);
      if (!entries.size) {
        registry.dispose();
      }
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      entries.clear();
      removeListener(document, 'click', onDocumentClick);
      if (fallbackTriggerRegistries.get(document) === registry) {
        fallbackTriggerRegistries.delete(document);
      }
      try {
        if (Reflect.get(document, triggerRegistryKey) === registry) {
          Reflect.deleteProperty(document, triggerRegistryKey);
        }
      } catch {
        // Ignore restricted document proxies on teardown.
      }
    },
  };

  let stored = false;
  try {
    if (Reflect.get(document, triggerRegistryKey) === undefined) {
      stored = Reflect.set(document, triggerRegistryKey, registry);
    }
  } catch {
    stored = false;
  }
  if (!stored) {
    fallbackTriggerRegistries.set(document, registry);
  }
  return registry;
}

function registerTriggerClick(document: Document, entry: TriggerEntry): () => void {
  const registry = resolveTriggerRegistry(document) ?? createTriggerRegistry(document);
  registry.add(entry);
  return () => {
    registry.delete(entry);
  };
}

function inDocument(node: Element, document: Document): boolean {
  return isConnectedNode(node) && ownerDocumentOf(node) === document;
}

function isNativeOpen({ options }: Layer): boolean {
  return matchesSelector(options.element, options.kind === 'modal' ? ':modal' : ':popover-open');
}

function isZeroResize(entry: ResizeObserverEntry): boolean {
  const box = entry.borderBoxSize?.[0];
  if (box) {
    return box.inlineSize === 0 && box.blockSize === 0;
  }
  return entry.contentRect.width === 0 && entry.contentRect.height === 0;
}

function preserveTextSelection(
  document: Document,
  candidates: readonly (Element | null | undefined)[],
): () => void {
  const view = liveViewOf(document);
  const ranges = new Map<HTMLInputElement | HTMLTextAreaElement, () => void>();
  for (const target of candidates) {
    if (
      !view ||
      !(target instanceof view.HTMLInputElement || target instanceof view.HTMLTextAreaElement)
    ) {
      continue;
    }
    const {
      selectionStart: start,
      selectionEnd: end,
      selectionDirection: direction,
      value,
    } = target;
    if (start !== null && end !== null) {
      ranges.set(target, () => {
        if (target.value === value && target.selectionStart !== null) {
          target.setSelectionRange(start, end, direction ?? 'none');
        }
      });
    }
  }
  return () => {
    const focused = deepFocus(document);
    if (
      view &&
      (focused instanceof view.HTMLInputElement || focused instanceof view.HTMLTextAreaElement)
    ) {
      ranges.get(focused)?.();
    }
  };
}

interface ClosingFocusTargets {
  readonly previousFocus: Element | null;
  readonly invoker: HTMLElement | null;
}

interface NativeModalClosingFocus extends ClosingFocusTargets {
  readonly stopWatching: (() => boolean) | undefined;
  readonly restoreSelection: () => void;
}

class Layer {
  readonly document: Document;
  phase: Phase = 'closed';
  runtime: OverlayRuntime | undefined;
  observedTrigger: HTMLElement | null = null;
  passive: boolean;
  onOpenChange: (open: boolean, reason: DismissReason) => void;
  dismissed = false;
  dismissPending = false;
  internal = false;
  disposed = false;
  focused = false;
  nativeRestoresFocus = false;
  nativeClosingFocus: NativeModalClosingFocus | undefined;
  activationPath: readonly Element[] | undefined;
  private anchor: HTMLElement | null = null;
  private focusBeforeOpen: WeakRef<Element> | null = null;
  private suppressNextTriggerClick = false;
  private cancelSuppressClick: (() => void) | undefined;
  private previousInert: boolean | undefined;
  private openRevision = 0;
  private waitingOpenRevision: number | undefined;
  private pendingOpenRequest = false;
  private unbindTrigger: (() => void) | undefined;
  private composingEscape: KeyboardEvent | undefined;

  constructor(readonly options: Registration) {
    const { element, kind, trigger, onOpenChange } = options;
    const owner = ownerDocumentOf(element);
    if (!owner) {
      throw new Error('Overlay carrier must belong to a Document.');
    }
    this.document = owner;
    this.passive = kind === 'manual' ? Boolean(options.passive) : false;
    this.onOpenChange = onOpenChange;
    if (kind !== 'modal') {
      setElementPopover(element, kind);
    }
    addListener(element, 'beforetoggle', this.beforeToggle);
    if (kind === 'modal') {
      addListener(element, 'close', this.onClose);
      addListener(element, 'cancel', this.onCancel);
    }
    this.setTrigger(trigger ?? null);
  }

  get active(): boolean {
    return this.phase === 'open';
  }

  get waitingToOpen(): boolean {
    return this.waitingOpenRevision === this.openRevision;
  }

  isOpen = (): boolean => this.active && isNativeOpen(this);

  // An explicit native dismissal already cleared the layer's open phase.
  hasLostNativeOpen = (): boolean => this.active && !isNativeOpen(this);

  private get restoresFocus(): boolean {
    const { options } = this;
    return options.kind !== 'manual' || options.returnFocus !== false;
  }

  // The shared runtime reads these targets across module boundaries. A manual
  // layer can follow its anchor while open without offering a closed focus target.
  get trigger(): HTMLElement | null {
    return this.phase === 'closed' && !this.restoresFocus ? null : this.anchor;
  }

  get previousFocus(): WeakRef<Element> | null {
    return this.focusBeforeOpen;
  }

  set previousFocus(value: WeakRef<Element> | null) {
    this.focusBeforeOpen = this.restoresFocus ? value : null;
  }

  get ownsCarrier(): boolean {
    return ownerDocumentOf(this.options.element) === this.document;
  }

  update = (patch: OverlayUpdate): void => {
    if (this.disposed) {
      return;
    }
    if (patch.onOpenChange !== undefined) {
      this.onOpenChange = patch.onOpenChange;
    }
    if ('passive' in patch && this.options.kind === 'manual') {
      this.passive = Boolean(patch.passive);
    }
    if ('trigger' in patch) {
      this.setTrigger(patch.trigger ?? null);
    }
  };

  setTrigger = (trigger: HTMLElement | null, originPath?: readonly Element[]): void => {
    this.activationPath = originPath;
    if (this.disposed || this.anchor === trigger) {
      return;
    }
    this.unbindTrigger?.();
    this.unbindTrigger = undefined;
    this.clearSuppressTriggerClick();
    this.anchor = trigger;
    const sameDocument = trigger !== null && ownerDocumentOf(trigger) === this.document;
    if (sameDocument && this.options.kind === 'auto') {
      const restoreInvoker = bindPopoverInvoker(
        trigger,
        this.phase === 'exiting' || !this.ownsCarrier ? null : this.options.element,
      );
      const unregisterClick =
        this.options.activation === 'component'
          ? undefined
          : registerTriggerClick(this.document, this);
      this.unbindTrigger = () => {
        unregisterClick?.();
        if (ownerDocumentOf(trigger) === this.document) {
          restoreInvoker?.();
        }
      };
    }
    if (this.options.kind !== 'modal' && (this.active || this.phase === 'exiting')) {
      const nextObserved = sameDocument ? trigger : null;
      if (this.observedTrigger !== nextObserved) {
        this.runtime?.watchTrigger(this.observedTrigger, nextObserved);
        this.observedTrigger = nextObserved;
      }
    }
  };

  updateTrigger(): void {
    const { trigger } = this;
    if (
      trigger &&
      this.unbindTrigger &&
      ownerDocumentOf(trigger) === this.document &&
      this.options.kind === 'auto'
    ) {
      setPopoverInvokerTarget(
        trigger,
        this.phase === 'exiting' || !this.ownsCarrier ? null : this.options.element,
      );
    }
  }

  setOpen = (open: boolean, options?: CloseOptions): void => {
    this.commitOpen(open, ++this.openRevision, options);
  };

  private commitOpen(open: boolean, revision: number, options?: CloseOptions): void {
    if (this.disposed || revision !== this.openRevision) {
      return;
    }
    this.runtime?.reconcile();
    if (!this.ownsCarrier || revision !== this.openRevision) {
      return;
    }
    if (!open) {
      this.finishExit(options);
      return;
    }
    if (this.phase === 'exiting') {
      if (!this.dismissed && this.runtime?.cancelExit(this)) {
        return;
      }
      this.runtime?.close(this, { returnFocus: false });
      if (this.disposed || revision !== this.openRevision) {
        return;
      }
    }
    if (this.phase === 'closed' && !this.dismissed) {
      if (this.dismissPending) {
        this.waitingOpenRevision = revision;
        queueMicrotask(() => this.commitOpen(true, revision));
      } else {
        this.waitingOpenRevision = undefined;
        runtimeFor(this.document)?.open(this);
      }
    }
  }

  requestOpen = (): void => {
    if (this.disposed || !this.ownsCarrier || this.phase === 'exiting') {
      return;
    }
    if (this.dismissPending) {
      if (!this.pendingOpenRequest) {
        this.pendingOpenRequest = true;
        // Native beforetoggle completes before the dismissal report and the next request.
        queueMicrotask(() => {
          this.pendingOpenRequest = false;
          this.requestOpen();
        });
      }
      return;
    }
    this.dismissed = false;
    this.onOpenChange(true, 'trigger');
  };

  beginExit = (): void => {
    if (this.active && this.ownsCarrier) {
      this.phase = 'exiting';
      this.updateTrigger();
      this.previousInert = getElementInert(this.options.element);
      setElementInert(this.options.element, true);
      this.runtime?.publishModal();
    }
  };

  resetExit(): void {
    if (this.previousInert !== undefined) {
      if (this.ownsCarrier) {
        setElementInert(this.options.element, this.previousInert);
      }
      this.previousInert = undefined;
    }
  }

  finishExit = (options?: CloseOptions): void => {
    this.openRevision++;
    this.dismissed = false;
    this.composingEscape = undefined;
    this.runtime?.close(this, options);
  };

  dispose = (): void => {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.openRevision++;
    const { element } = this.options;
    this.unbindTrigger?.();
    this.unbindTrigger = undefined;
    this.clearSuppressTriggerClick();
    removeListener(element, 'beforetoggle', this.beforeToggle);
    removeListener(element, 'close', this.onClose);
    removeListener(element, 'cancel', this.onCancel);
    this.runtime?.close(this, this.restoresFocus ? undefined : { returnFocus: false });
    this.anchor = null;
    this.previousFocus = null;
  };

  armSuppressTriggerClick(view: Realm | null): void {
    this.clearSuppressTriggerClick();
    this.suppressNextTriggerClick = true;
    const clear = (): void => this.clearSuppressTriggerClick();
    addListener(this.document, 'pointerdown', clear, true);
    addListener(this.document, 'keydown', clear, true);
    const timer = view?.setTimeout(clear, SUPPRESS_CLICK_TIMEOUT_MS);
    this.cancelSuppressClick = () => {
      removeListener(this.document, 'pointerdown', clear, true);
      removeListener(this.document, 'keydown', clear, true);
      if (view && timer !== undefined && liveViewOf(this.document) === view) {
        try {
          view.clearTimeout(timer);
        } catch {
          // Ignore detached frame teardown.
        }
      }
    };
  }

  clearSuppressTriggerClick(): void {
    this.suppressNextTriggerClick = false;
    this.cancelSuppressClick?.();
    this.cancelSuppressClick = undefined;
  }

  show(): void {
    const { options, trigger } = this;
    this.operate(() => {
      if (options.kind === 'modal') {
        const restore = options.prepareInitialFocus?.();
        try {
          showDialogModal(options.element);
        } finally {
          restore?.();
        }
      } else {
        showElementPopover(
          options.element,
          options.kind === 'auto' && trigger ? trigger : undefined,
        );
      }
    });
  }

  hide(): void {
    if (!this.ownsCarrier) {
      return;
    }
    const { options } = this;
    this.operate(() => {
      if (options.kind === 'modal') {
        // A disconnected or readmitted non-modal dialog can retain its open attribute.
        if (isDialogOpen(options.element)) {
          closeDialog(options.element);
        }
      } else if (isNativeOpen(this)) {
        hideElementPopover(options.element);
      }
    });
  }

  triggerPathIndex(path: readonly EventTarget[]): number {
    const { trigger } = this;
    if (
      this.disposed ||
      !trigger ||
      !this.ownsCarrier ||
      !isConnectedNode(trigger) ||
      ownerDocumentOf(trigger) !== this.document
    ) {
      return -1;
    }
    return path.indexOf(trigger);
  }

  handleTriggerClick(event: MouseEvent): void {
    event.preventDefault();
    this.runtime?.reconcile();
    if (this.suppressNextTriggerClick) {
      this.clearSuppressTriggerClick();
      return;
    }
    if (this.active) {
      this.onOpenChange(false, 'trigger');
    } else if (
      this.trigger &&
      isConnectedNode(this.trigger) &&
      ownerDocumentOf(this.trigger) === this.document
    ) {
      this.requestOpen();
    }
  }

  private operate(operation: () => void): void {
    const previous = this.internal;
    this.internal = true;
    try {
      operation();
    } finally {
      this.internal = previous;
    }
  }

  private beforeToggle = (event: ToggleEvent): void => {
    if (!this.ownsCarrier || this.internal) {
      return;
    }
    if (
      event.newState === 'open' &&
      this.options.kind === 'auto' &&
      this.options.activation === 'component'
    ) {
      event.preventDefault();
      return;
    }
    if (event.newState !== 'closed') {
      return;
    }
    if (this.options.kind === 'modal') {
      // beforetoggle fires before the browser clears :modal.
      this.runtime?.watchNativeModalClose?.(this);
      queueMicrotask(() => this.runtime?.reconcile());
    } else {
      this.runtime?.nativeDismiss(this);
    }
  };

  private onClose = (): void => {
    this.runtime?.reconcile();
  };

  protectComposingEscape(event: KeyboardEvent): void {
    this.composingEscape = event;
    this.document.defaultView?.setTimeout(() => {
      if (this.composingEscape === event) {
        this.composingEscape = undefined;
      }
    }, 0);
  }

  private onCancel = (event: Event): void => {
    if (!this.ownsCarrier || event.defaultPrevented || this.phase === 'closed') {
      return;
    }
    event.preventDefault();
    // Some browsers dispatch native cancel before ending the IME composition.
    if (this.composingEscape) {
      this.composingEscape = undefined;
      return;
    }
    if (this.active) {
      this.onOpenChange(false, 'cancel');
    }
  };
}

class OverlayRuntime implements OverlayRuntimeProtocol {
  private readonly pending = new Set<Layer>();
  private readonly deferredOpens = new Set<Layer>();
  private readonly stack: Layer[] = [];
  private readonly resize: ResizeObserver | null;
  private readonly resizeTargets = new Map<Element, number>();
  private readonly mutations: MutationObserver;
  private readonly modalAncestors = new Set<Element>();
  private readonly registeredVersions = new Set<string>();
  private readonly viewRef: Realm;
  private transactions = 0;
  private showing = 0;
  private needsSync = false;
  private releaseScroll: (() => void) | undefined;
  private modalAncestry: Element[] = [];
  private pointerTarget: Element | null = null;
  private pointerPath: readonly EventTarget[] = [];
  private pointerTimeout: number | undefined;
  private pendingReports = 0;

  constructor(
    private readonly document: Document,
    view: Realm,
  ) {
    this.viewRef = view;
    this.resize =
      typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(this.onResize) : null;
    this.mutations = new view.MutationObserver(this.onMutations);
    addListener(document, 'keydown', this.onEscapeCapture, true);
    addListener(document, 'keydown', this.onEscape);
    addListener(document, 'focusin', this.onFocus, true);
    addListener(document, 'pointerdown', this.onPointer, true);
    addListener(document, 'pointerup', this.endPointer, true);
    addListener(document, 'pointercancel', this.endPointer, true);
    addListener(document, 'contextmenu', this.clearPointer, true);
    addListener(document, 'fullscreenchange', this.reconcile);
    addListener(view, 'blur', this.clearPointer);
  }

  trackVersion(version: string): void {
    this.registeredVersions.add(version);
  }

  originPath(target: Element): readonly Element[] {
    const path: Element[] = [];
    const layers = [...this.stack, ...this.pending];
    let node: Element | null = target;
    while (node && !path.includes(node)) {
      path.push(node);
      const layer = layers.findLast(({ options }) => options.element === node);
      if (layer?.activationPath) {
        // The launching popup and its anchor can both have unmounted before native autofocus.
        return path.concat(layer.activationPath);
      }
      node = layer?.trigger ?? getComposedParentElement(node);
    }
    return path;
  }

  isTrackedModal(dialog: Element): boolean {
    for (let index = this.stack.length - 1; index >= 0; index--) {
      const layer = this.stack[index]!;
      if (layer.options.kind === 'modal' && layer.options.element === dialog) {
        return true;
      }
    }
    return false;
  }

  open(layer: Layer): void {
    this.transactions++;
    try {
      this.reconcile();
      if (layer.disposed || layer.phase !== 'closed' || layer.dismissed) {
        return;
      }
      if (this.showing) {
        // Chromium forbids nested showPopover calls, including from native autofocus.
        layer.runtime = this;
        this.deferredOpens.add(layer);
        return;
      }
      const activeFocus = deepFocus(this.document);
      layer.previousFocus = activeFocus ? new WeakRef(activeFocus) : null;
      layer.phase = 'opening';
      layer.runtime = this;
      this.pending.add(layer);
      if (!layer.disposed && layer.phase === 'opening' && this.alive(layer)) {
        try {
          this.show(layer);
        } catch {
          // InvalidStateError or consumer-invalidated carriers roll back cleanly below.
        }
        if (layer.runtime === this) {
          this.admit();
        } else if (!layer.runtime) {
          layer.hide();
        }
      }
    } finally {
      try {
        if (this.pending.has(layer)) {
          const notifyLost = !layer.disposed;
          layer.hide();
          this.detach(layer);
          if (notifyLost) {
            this.reportDismiss(layer, 'lost', false, { previousFocus: null, invoker: null });
          }
        }
      } finally {
        this.completeTransaction();
      }
    }
  }

  private show(layer: Layer): void {
    this.showing++;
    try {
      layer.show();
    } finally {
      this.showing--;
    }
  }

  cancelExit(layer: Layer): boolean {
    if (layer.phase !== 'exiting' || layer.runtime !== this) {
      return false;
    }
    if (!this.alive(layer) || !isNativeOpen(layer)) {
      return false;
    }
    layer.phase = 'open';
    layer.resetExit();
    layer.updateTrigger();
    this.publishModal();
    return true;
  }

  close(layer: Layer, options?: CloseOptions): void {
    this.transactions++;
    let stopFocusWatch: (() => boolean) | undefined;
    try {
      const shouldReturnFocus = options?.returnFocus !== false && this.canReturnFocus(layer);
      const hadFocus = shouldReturnFocus && this.ownedFocus(layer);
      const previousFocus = layer.previousFocus?.deref() ?? null;
      const invoker = layer.trigger;
      // Native dialog close can move the caret when it restores a lower editor.
      const restoreSelection =
        hadFocus && layer.options.kind === 'modal'
          ? preserveTextSelection(this.document, [
              layer.options.getReturnFocus?.(),
              invoker,
              previousFocus,
            ])
          : undefined;
      stopFocusWatch = hadFocus ? this.watchClosingFocus(layer, previousFocus) : undefined;
      layer.beginExit();
      // A projection subscriber may synchronously dispose this layer.
      if (layer.runtime === this) {
        layer.hide();
        this.detach(layer);
        this.reconcile();
        const externalFocus = stopFocusWatch?.();
        stopFocusWatch = undefined;
        if (hadFocus && !externalFocus) {
          this.returnFocus(layer, { previousFocus, invoker });
          restoreSelection?.();
        }
      }
    } finally {
      stopFocusWatch?.();
      this.completeTransaction();
    }
  }

  watchNativeModalClose(layer: Layer): void {
    const { options } = layer;
    if (
      options.kind !== 'modal' ||
      !layer.active ||
      !this.ownedFocus(layer) ||
      layer.nativeClosingFocus
    ) {
      return;
    }
    const previousFocus = layer.previousFocus?.deref() ?? null;
    layer.nativeClosingFocus = {
      previousFocus,
      invoker: layer.trigger,
      stopWatching: this.watchClosingFocus(layer, previousFocus),
      restoreSelection: preserveTextSelection(this.document, [
        options.getReturnFocus?.(),
        layer.trigger,
        previousFocus,
      ]),
    };
  }

  nativeDismiss(layer: Layer): void {
    if (layer.active || layer.phase === 'exiting') {
      if (
        layer.options.kind === 'auto' &&
        layer.options.activation !== 'component' &&
        layer.trigger &&
        this.pointerTarget &&
        composedContains(layer.trigger, this.pointerTarget)
      ) {
        layer.armSuppressTriggerClick(this.liveView());
      }
      this.finalDismiss(layer, 'native', true);
      if (this.stack.length) {
        // beforetoggle fires before the browser clears :popover-open on the closing layer.
        queueMicrotask(() => this.reconcile());
      }
    }
  }

  resolveModal(physical = false): HTMLDialogElement | null {
    if (physical) {
      // showModal dispatches blur and focus before focusin admits the opening layer.
      // Reentrant opens are deferred, so at most one pending layer is natively open.
      for (const layer of this.pending) {
        if (
          layer.options.kind === 'modal' &&
          inDocument(layer.options.element, this.document) &&
          isNativeOpen(layer)
        ) {
          return layer.options.element;
        }
      }
    }
    for (let index = this.stack.length - 1; index >= 0; index--) {
      const layer = this.stack[index]!;
      const { options } = layer;
      if (options.kind !== 'modal' || !isNativeOpen(layer)) {
        continue;
      }
      if (
        physical ? inDocument(options.element, this.document) : layer.active && this.alive(layer)
      ) {
        return options.element;
      }
    }
    return null;
  }

  publishModal(): void {
    const view = this.liveView();
    if (!view) {
      return;
    }
    const ancestry = Array.from(composedAncestors(this.resolveModal()));
    if (this.hasModalAncestryChanged(ancestry)) {
      this.modalAncestry = ancestry;
      dispatchTargetEvent(this.document, new view.Event(modalChange));
    }
  }

  watchTrigger(previous: HTMLElement | null, current: HTMLElement | null): void {
    this.unobserve(previous);
    this.observe(current);
  }

  private liveView(): Realm | null {
    const view = liveViewOf(this.document);
    return view === this.viewRef ? view : null;
  }

  private hasModalAncestryChanged(ancestry: readonly Element[]): boolean {
    return (
      ancestry.length !== this.modalAncestry.length ||
      ancestry.some((ancestor, index) => ancestor !== this.modalAncestry[index])
    );
  }

  private observe(element: HTMLElement | null): void {
    if (element && this.resize) {
      const count = this.resizeTargets.get(element) ?? 0;
      if (count === 0) {
        this.resize.observe(element, { box: 'border-box' });
      }
      this.resizeTargets.set(element, count + 1);
    }
  }

  private unobserve(element: HTMLElement | null): void {
    if (element && this.resize) {
      const count = this.resizeTargets.get(element);
      if (count === 1) {
        this.resize.unobserve(element);
        this.resizeTargets.delete(element);
      } else if (count) {
        this.resizeTargets.set(element, count - 1);
      }
    }
  }

  private alive(layer: Layer): boolean {
    if (!this.liveView()) {
      return false;
    }
    const { element, kind } = layer.options;
    if (!inDocument(element, this.document) || hasHiddenAncestor(element, false)) {
      return false;
    }
    if (kind !== 'modal' && layer.trigger) {
      if (!inDocument(layer.trigger, this.document) || hasHiddenAncestor(layer.trigger, true)) {
        return false;
      }
    }
    return true;
  }

  private admit(): void {
    for (const layer of this.pending) {
      if (!this.alive(layer) || !isNativeOpen(layer)) {
        continue;
      }
      this.pending.delete(layer);
      layer.clearSuppressTriggerClick();
      layer.nativeRestoresFocus =
        layer.options.kind === 'modal' ||
        (layer.options.kind === 'auto' &&
          layer.options.resolveFocusTrigger !== undefined &&
          !this.hasNativePopoverPeer(layer));
      layer.phase = 'open';
      this.stack.push(layer);
      layer.updateTrigger();
      this.observe(layer.options.element);
      if (layer.options.kind !== 'modal' && layer.trigger) {
        layer.observedTrigger = layer.trigger;
        this.observe(layer.trigger);
      }
      if (layer.options.kind === 'modal') {
        this.releaseScroll ??= lockDocumentScroll(this.document);
        this.watchModals();
      }
    }
  }

  private hasNativePopoverPeer(layer: Layer): boolean {
    const own = layer.options.element;
    const isPeer = (element: Element): boolean => {
      if (element === own || !matchesSelector(element, ':popover-open')) {
        return false;
      }
      const mode = getElementPopover(element);
      return mode === 'auto' || mode === 'hint';
    };
    return (
      this.stack.some(({ options }) => isPeer(options.element)) ||
      [...composedAncestors(own), ...composedAncestors(layer.trigger)].some(isPeer) ||
      querySelectorAllSafe(this.document, ':popover-open').some(isPeer)
    );
  }

  private detach(layer: Layer): void {
    layer.nativeClosingFocus?.stopWatching?.();
    layer.nativeClosingFocus = undefined;
    const index = this.stack.indexOf(layer);
    if (index >= 0) {
      this.stack.splice(index, 1);
      this.unobserve(layer.options.element);
      if (layer.observedTrigger) {
        this.unobserve(layer.observedTrigger);
      }
    }
    layer.observedTrigger = null;
    this.pending.delete(layer);
    this.deferredOpens.delete(layer);
    layer.runtime = undefined;
    layer.phase = 'closed';
    layer.focused = false;
    layer.previousFocus = null;
    layer.resetExit();
    if (!layer.disposed) {
      layer.updateTrigger();
    }
    if (index >= 0 && layer.options.kind === 'modal') {
      this.watchModals();
    }
  }

  reconcile = (): void => {
    this.admit();
    for (const layer of [...this.stack]) {
      if (layer.runtime !== this || layer.internal) {
        continue;
      }
      if (!this.alive(layer) || !isNativeOpen(layer)) {
        this.finalDismiss(layer, 'lost');
      }
    }
  };

  private onResize = (entries: ResizeObserverEntry[]): void => {
    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index]!;
      if (
        isZeroResize(entry) ||
        !isConnectedNode(entry.target) ||
        ownerDocumentOf(entry.target) !== this.document
      ) {
        this.reconcile();
        return;
      }
    }
  };

  private watchModals(): void {
    this.mutations.disconnect();
    this.modalAncestors.clear();
    const observedParents = new Set<ParentNode>();
    for (const { options } of this.stack) {
      if (options.kind !== 'modal') {
        continue;
      }
      this.mutations.observe(options.element, { attributes: true, attributeFilter: ['open'] });
      for (const ancestor of composedAncestors(options.element)) {
        this.modalAncestors.add(ancestor);
        const parent = parentNodeOf(ancestor);
        if (parent && !observedParents.has(parent)) {
          observedParents.add(parent);
          this.mutations.observe(parent, { childList: true });
        }
      }
    }
  }

  private onMutations = (records: MutationRecord[]): void => {
    let relevant = false;
    for (let index = 0; index < records.length; index++) {
      const record = records[index]!;
      if (record.type === 'attributes') {
        relevant = true;
        break;
      }
      const { removedNodes } = record;
      for (let nodeIndex = 0; nodeIndex < removedNodes.length; nodeIndex++) {
        if (this.modalAncestors.has(removedNodes[nodeIndex] as Element)) {
          relevant = true;
          break;
        }
      }
      if (relevant) {
        break;
      }
    }
    if (relevant) {
      this.reconcile();
      this.publishModal();
      if (this.stack.some(({ options }) => options.kind === 'modal')) {
        this.watchModals();
      }
    }
  };

  private ownedFocus(layer: Layer): boolean {
    const focus = deepFocus(this.document);
    return (
      composedContains(layer.options.element, focus) ||
      ((focus === documentBodyOf(this.document) || !focus) && layer.focused)
    );
  }

  private returnFocus(layer: Layer, { previousFocus, invoker }: ClosingFocusTargets): void {
    const isStillOwned = (): boolean => {
      const current = deepFocus(this.document);
      return (
        (!current ||
          current === documentBodyOf(this.document) ||
          current === previousFocus ||
          composedContains(layer.options.element, current)) &&
        (!this.pointerTarget ||
          this.pointerPath.includes(layer.options.element) ||
          composedContains(layer.options.element, this.pointerTarget))
      );
    };
    if (!isStillOwned()) {
      return;
    }
    if (layer.options.kind === 'modal' && !layer.options.resolveFocusTrigger) {
      const targets = [layer.options.getReturnFocus?.(), invoker, previousFocus];
      for (const target of targets) {
        if (!target || matchesSelector(target, '[aria-disabled="true" i]')) {
          continue;
        }
        const before = deepFocus(this.document);
        if (focusElement(target, this.document)) {
          return;
        }
        // A focus handler may synchronously redirect to the next workflow.
        const after = deepFocus(this.document);
        if (after && after !== before && after !== documentBodyOf(this.document)) {
          return;
        }
      }
      return;
    }
    const restore = (trigger: HTMLElement | null): void => {
      if (focusElement(trigger, this.document)) {
        return;
      }
      if (
        layer.options.resolveFocusTrigger &&
        previousFocus &&
        matchesSelector(previousFocus, '[aria-disabled="true" i]')
      ) {
        if (deepFocus(this.document) === previousFocus) {
          blurElement(previousFocus);
        }
      } else {
        focusElement(previousFocus, this.document);
      }
    };
    if (layer.options.resolveFocusTrigger) {
      layer.options.resolveFocusTrigger((trigger) => {
        if (!layer.disposed && layer.phase === 'closed' && isStillOwned()) {
          restore(trigger);
        }
      });
    } else {
      restore(layer.trigger);
    }
  }

  private canReturnFocus(layer: Layer): boolean {
    const { options } = layer;
    return options.kind !== 'manual' || options.returnFocus !== false;
  }

  private watchClosingFocus(
    layer: Layer,
    previousFocus: Element | null,
  ): (() => boolean) | undefined {
    const modal = layer.options.kind === 'modal';
    if (!modal && !layer.options.resolveFocusTrigger) {
      return undefined;
    }
    // A dialog or the first auto/hint popover can restore the focus it saved on entry.
    // Ignore that one native restoration while preserving deliberate focus changes.
    const active = deepFocus(this.document);
    const style = previousFocus && getComputedStyleSafe(previousFocus);
    let expectedNativeFocus =
      layer.nativeRestoresFocus &&
      composedContains(layer.options.element, active) &&
      previousFocus &&
      inDocument(previousFocus, this.document) &&
      previousFocus.getClientRects().length > 0 &&
      !matchesSelector(previousFocus, ':disabled') &&
      !hasHiddenAncestor(previousFocus, true) &&
      !isInertElement(previousFocus, modal ? 'local' : 'document') &&
      style?.visibility !== 'hidden' &&
      style?.visibility !== 'collapse'
        ? previousFocus
        : null;
    let externalFocus = false;
    const onFocus = (): void => {
      const target = deepFocus(this.document);
      if (
        !target ||
        target === documentBodyOf(this.document) ||
        composedContains(layer.options.element, target)
      ) {
        return;
      }
      // During beforetoggle the panel is still open. Native restoration can
      // only happen after the browser hides it.
      if (target === expectedNativeFocus && !isNativeOpen(layer)) {
        expectedNativeFocus = null;
      } else {
        externalFocus = true;
      }
    };
    addListener(this.document, 'focusin', onFocus, true);
    if (
      active &&
      expectedNativeFocus &&
      matchesSelector(expectedNativeFocus, '[aria-disabled="true" i]')
    ) {
      // Release focus before native hide so the browser skips its saved disabled source.
      blurElement(active);
    }
    return () => {
      removeListener(this.document, 'focusin', onFocus, true);
      return externalFocus;
    };
  }

  private reportDismiss(
    layer: Layer,
    reason: DismissReason,
    hadFocus: boolean,
    targets: ClosingFocusTargets,
    nativeClosingFocus?: NativeModalClosingFocus,
  ): void {
    layer.dismissed = true;
    layer.dismissPending = true;
    const stopFocusWatch =
      nativeClosingFocus?.stopWatching ??
      (hadFocus ? this.watchClosingFocus(layer, targets.previousFocus) : undefined);
    if (layer.options.kind === 'auto') {
      layer.options.onDismissStart?.(reason, this.pointerTarget);
    }
    this.pendingReports++;
    queueMicrotask(() => {
      try {
        const externalFocus = stopFocusWatch?.();
        if (!layer.disposed) {
          const modal = layer.options.kind === 'modal';
          if (
            hadFocus &&
            !externalFocus &&
            layer.phase === 'closed' &&
            !(modal && layer.waitingToOpen)
          ) {
            try {
              this.returnFocus(layer, targets);
              nativeClosingFocus?.restoreSelection();
            } catch (error) {
              this.liveView()?.reportError(error);
            }
          }
          // A synchronous authoritative close supersedes the report. The same
          // closing can still owe a focus return.
          if (!layer.disposed && (!modal || layer.dismissed)) {
            layer.onOpenChange(false, reason);
          }
        }
      } finally {
        layer.dismissPending = false;
        this.pendingReports--;
        this.finishIdle();
      }
    });
  }

  private finalDismiss(layer: Layer, reason: DismissReason, browserClosing = false): void {
    const nativeClosingFocus = layer.nativeClosingFocus;
    layer.nativeClosingFocus = undefined;
    const wasActive = layer.active;
    const hadFocus =
      (wasActive || layer.phase === 'exiting') &&
      this.canReturnFocus(layer) &&
      (nativeClosingFocus !== undefined ||
        this.ownedFocus(layer) ||
        (layer.options.kind === 'modal' && layer.focused));
    // Keep the closing opening's invoker and previous focus across any React
    // commit that clears or updates the runtime handle before reporting loss.
    const targets = nativeClosingFocus ?? {
      previousFocus: layer.previousFocus?.deref() ?? null,
      invoker: layer.trigger,
    };
    this.transactions++;
    try {
      if (wasActive) {
        this.reportDismiss(layer, reason, hadFocus, targets, nativeClosingFocus);
      } else if (hadFocus) {
        nativeClosingFocus?.stopWatching?.();
        this.pendingReports++;
        queueMicrotask(() => {
          try {
            if (!layer.disposed && layer.phase === 'closed') {
              this.returnFocus(layer, targets);
            }
          } finally {
            this.pendingReports--;
            this.finishIdle();
          }
        });
      }
      if (!browserClosing) {
        layer.hide();
      }
      this.detach(layer);
    } finally {
      this.completeTransaction();
    }
  }

  private completeTransaction(): void {
    this.needsSync = true;
    if (--this.transactions === 0) {
      // Reconciling or opening a deferred layer can synchronously admit or close another layer.
      this.transactions++;
      try {
        let passes = 0;
        while (this.needsSync) {
          if (++passes > MAX_SYNC_PASSES) {
            this.deferredOpens.clear();
            this.liveView()?.reportError(
              new Error('OverlayRuntime exceeded maximum synchronous reconciliation passes.'),
            );
            break;
          }
          this.needsSync = false;
          this.reconcile();
          if (this.releaseScroll && !this.stack.some(({ options }) => options.kind === 'modal')) {
            const release = this.releaseScroll;
            this.releaseScroll = undefined;
            release();
          }
          this.publishModal();
          for (const layer of [...this.deferredOpens]) {
            this.deferredOpens.delete(layer);
            try {
              this.open(layer);
            } catch (error) {
              this.liveView()?.reportError(error);
            }
          }
        }
      } finally {
        if (this.releaseScroll && !this.stack.some(({ options }) => options.kind === 'modal')) {
          const release = this.releaseScroll;
          this.releaseScroll = undefined;
          try {
            release();
          } catch {
            // Preserve teardown when the frame has navigated.
          }
        }
        this.transactions--;
        this.finishIdle();
      }
    }
  }

  private onFocus = (event: FocusEvent): void => {
    this.admit();
    if (!this.stack.length) {
      return;
    }
    const path = event.composedPath();
    for (const layer of this.stack) {
      // Retain the last ownership across native focus restoration. Some
      // browsers clear :modal without sending a dialog beforetoggle.
      if (layer.options.kind === 'modal' && !isNativeOpen(layer)) {
        continue;
      }
      layer.focused = path.includes(layer.options.element);
    }
  };

  private hasFocusSensitiveLayer(): boolean {
    for (const layer of this.stack) {
      if (layer.focused || layer.options.kind !== 'manual' || !layer.passive) {
        return true;
      }
    }
    return false;
  }

  private onPointer = (event: PointerEvent): void => {
    if (!this.hasFocusSensitiveLayer()) {
      return;
    }
    const view = this.liveView();
    if (view && this.pointerTimeout !== undefined) {
      view.clearTimeout(this.pointerTimeout);
      this.pointerTimeout = undefined;
    }
    const raw = event.target;
    // Keep the path of the gesture while React can remove its clicked element.
    this.pointerPath = event.composedPath();
    this.pointerTarget =
      isElement(raw) && !hasShadowRoot(raw) ? raw : elementFromTarget(this.pointerPath[0]);
  };

  private clearPointer = (): void => {
    const view = this.liveView();
    if (view && this.pointerTimeout !== undefined) {
      view.clearTimeout(this.pointerTimeout);
      this.pointerTimeout = undefined;
    }
    this.pointerTarget = null;
    this.pointerPath = [];
  };

  private endPointer = (): void => {
    if (!this.pointerTarget) {
      return;
    }
    const view = this.liveView();
    if (!view) {
      this.clearPointer();
      return;
    }
    if (this.pointerTimeout !== undefined) {
      view.clearTimeout(this.pointerTimeout);
    }
    this.pointerTimeout = view.setTimeout(() => {
      this.pointerTimeout = undefined;
      this.clearPointer();
    }, 0);
  };

  private findForeignEscape(event: KeyboardEvent, candidate: Layer): 'manual' | 'other' | null {
    const focus = deepFocus(this.document);
    const own = new Set(this.stack.map(({ options }) => options.element as Element));
    for (const node of [...event.composedPath(), ...composedAncestors(focus)]) {
      if (isElement(node)) {
        if (
          matchesSelector(node, ':popover-open, :modal') &&
          !own.has(node) &&
          !composedContains(node, candidate.options.element) &&
          !(
            candidate.options.kind !== 'modal' &&
            candidate.trigger &&
            composedContains(node, candidate.trigger)
          )
        ) {
          return matchesSelector(node, ':popover-open') && getElementPopover(node) === 'manual'
            ? 'manual'
            : 'other';
        }
      }
    }
    return null;
  }

  private resolveEscapeTargets(): {
    readonly barrier: Layer | undefined;
    readonly layer: Layer | undefined;
  } {
    const barrierIndex = this.stack.findLastIndex(({ options }) => options.kind === 'modal');
    const barrier = barrierIndex >= 0 ? this.stack[barrierIndex] : undefined;
    const layer = this.stack.findLast((entry, index) => {
      const { options } = entry;
      return (
        entry.active &&
        (options.kind !== 'manual' || !entry.passive) &&
        (!barrier ||
          entry === barrier ||
          (barrier.active &&
            index > barrierIndex &&
            (composedContains(barrier.options.element, options.element) ||
              (options.kind !== 'modal' &&
                entry.trigger !== null &&
                composedContains(barrier.options.element, entry.trigger)))))
      );
    });
    return { barrier, layer };
  }

  private onEscapeCapture = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) {
      return;
    }
    const { barrier, layer } = this.resolveEscapeTargets();
    if (event.isComposing || event.keyCode === 229) {
      barrier?.protectComposingEscape?.(event);
      return;
    }
    const candidate = layer ?? barrier;
    if (!candidate) {
      return;
    }
    const foreign = this.findForeignEscape(event, candidate);
    if (foreign) {
      foreignEscapes.set(event, foreign);
    }
  };

  private onEscape = (event: KeyboardEvent): void => {
    const capturedForeign = foreignEscapes.get(event) ?? null;
    foreignEscapes.delete(event);
    if (!event.isComposing && this.pointerTarget) {
      this.clearPointer();
    }
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }
    this.reconcile();
    const { barrier, layer } = this.resolveEscapeTargets();
    const candidate = layer ?? barrier;
    if (!candidate) {
      return;
    }
    const foreign = capturedForeign ?? this.findForeignEscape(event, candidate);
    if (foreign) {
      // Foreign manual popovers have no native Escape watcher; shield underlying native layers.
      if (foreign === 'manual' && candidate.options.kind !== 'manual') {
        event.preventDefault();
      }
      return;
    }
    if (!layer) {
      event.preventDefault();
      return;
    }
    if (layer.options.kind === 'auto') {
      const insideNativeModal =
        layer.options.activation === 'component' &&
        Array.from(composedAncestors(layer.options.element)).some((element) =>
          matchesSelector(element, 'dialog:modal'),
        );
      if (barrier?.active || insideNativeModal) {
        event.preventDefault();
        this.finalDismiss(layer, 'escape');
      }
      return;
    }
    event.preventDefault();
    layer.onOpenChange(false, 'escape');
  };

  private finishIdle(): void {
    if (
      this.stack.length ||
      this.pending.size ||
      this.deferredOpens.size ||
      this.transactions ||
      this.pendingReports
    ) {
      return;
    }
    this.resize?.disconnect();
    this.mutations.disconnect();
    if (this.releaseScroll) {
      const release = this.releaseScroll;
      this.releaseScroll = undefined;
      try {
        release();
      } catch {
        // Ignore cross-origin frame teardown.
      }
    }
    this.clearPointer();
    removeListener(this.document, 'keydown', this.onEscapeCapture, true);
    removeListener(this.document, 'keydown', this.onEscape);
    removeListener(this.document, 'focusin', this.onFocus, true);
    removeListener(this.document, 'pointerdown', this.onPointer, true);
    removeListener(this.document, 'pointerup', this.endPointer, true);
    removeListener(this.document, 'pointercancel', this.endPointer, true);
    removeListener(this.document, 'contextmenu', this.clearPointer, true);
    removeListener(this.document, 'fullscreenchange', this.reconcile);
    const view = this.liveView();
    if (view) {
      removeListener(view, 'blur', this.clearPointer);
    }
    const isCurrent = resolveOverlayRuntime(this.document) === this;
    deleteFallbackOverlayRuntime(this.document, this);
    if (!isCurrent) {
      return;
    }
    try {
      if (Reflect.get(this.document, OVERLAY_RUNTIME_KEY) === this) {
        Reflect.deleteProperty(this.document, OVERLAY_RUNTIME_KEY);
      }
      const versions: unknown = Reflect.get(this.document, versionsKey);
      if (isVersionSet(versions)) {
        for (const version of this.registeredVersions) {
          versions.delete(version);
        }
        if (!versions.size) {
          Reflect.deleteProperty(this.document, versionsKey);
        }
      }
    } catch {
      // Ignore restricted document proxies on teardown.
    }
  }
}

function recordVersion(document: Document, runtime: OverlayRuntimeProtocol): void {
  try {
    const existing: unknown = Reflect.get(document, versionsKey);
    const storedVersions = isVersionSet(existing) ? existing : new Set<string>();
    if (storedVersions.size && !storedVersions.has(PACKAGE_VERSION) && devWarningsEnabled()) {
      console.warn('Unica overlay runtimes from different package versions share a document.');
    }
    storedVersions.add(PACKAGE_VERSION);
    Reflect.set(document, versionsKey, storedVersions);
    if (typeof runtime.trackVersion === 'function') {
      runtime.trackVersion(PACKAGE_VERSION);
    }
  } catch {
    // Ignore restricted document proxies.
  }
}

function runtimeFor(document: Document): OverlayRuntime | undefined {
  const view = liveViewOf(document);
  if (!view) {
    return undefined;
  }
  const current = resolveOverlayRuntime(document) as OverlayRuntime | undefined;
  if (current) {
    if (!joinedRuntimes.has(current)) {
      joinedRuntimes.add(current);
      recordVersion(document, current);
    }
    return current;
  }
  const runtime = new OverlayRuntime(document, view);
  joinedRuntimes.add(runtime);
  recordVersion(document, runtime);
  let stored = false;
  try {
    // Never overwrite an unrelated value occupying OVERLAY_RUNTIME_KEY.
    if (Reflect.get(document, OVERLAY_RUNTIME_KEY) === undefined) {
      stored = Reflect.set(document, OVERLAY_RUNTIME_KEY, runtime);
    }
  } catch {
    stored = false;
  }
  if (!stored) {
    setFallbackOverlayRuntime(document, runtime);
  }
  return runtime;
}

/** Register a carrier in its owner document. Re-register if that document changes. */
export function registerOverlay(options: Registration): OverlayHandle {
  return new Layer(options);
}

export function resolveToastPortalHost(container: HTMLElement | null): HTMLElement | null {
  if (!container) {
    return null;
  }
  const document = ownerDocumentOf(container);
  if (!document) {
    return null;
  }
  const modal = resolveOverlayRuntime(document)?.resolveModal();
  if (!modal) {
    return container;
  }
  if (container === documentBodyOf(document) || composedContains(container, modal)) {
    return modal;
  }
  return composedContains(modal, container) ? container : null;
}

export function subscribeToModalChanges(document: Document, notify: () => void): () => void {
  addListener(document, modalChange, notify);
  return () => removeListener(document, modalChange, notify);
}
