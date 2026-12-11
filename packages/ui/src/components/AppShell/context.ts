import { createContext } from 'react';
import type { Context, ReactNode, RefCallback, RefObject } from 'react';
import type {
  AppShellMessages,
  AppShellPanel,
  AppShellPresentation,
  AppShellRailPresentation,
} from './types.js';
import type { InspectorHeader, RegisterInspectorAside } from './useInspectorHeader.js';

export type ShellRange = 'small' | 'compact' | 'intermediate' | 'wide';

export const defaultMessages: AppShellMessages = {
  skipToContent: 'Skip to content',
  canvas: 'Workspace canvas',
  navigation: 'Navigation',
  inspector: 'Inspector',
  workspaceSections: 'Workspace sections',
  showNavigation: 'Show navigation',
  hideNavigation: 'Hide navigation',
  showInspector: 'Show inspector',
  hideInspector: 'Hide inspector',
  closeNavigation: 'Close navigation',
  closeInspector: 'Close inspector',
  resizeNavigation: 'Resize navigation',
  resizeInspector: 'Resize inspector',
};

export interface DockFocusTransfer {
  readonly host: HTMLElement;
  readonly dialog: HTMLDialogElement;
  readonly trigger: HTMLElement | null;
}

export interface ShellFrame {
  readonly root: HTMLDivElement | null;
  readonly range: ShellRange | null;
  readonly leftRail: ReactNode;
  readonly railPresent: boolean;
  readonly inspectRail: RefCallback<HTMLElement>;
  readonly readRail: () => boolean;
  readonly contained: boolean;
  readonly canvasId: string;
  readonly rememberDialog: (modal: Element, owner: AppShellPanel) => void;
  readonly messages: AppShellMessages;
  /** Retain the origin across DOM removal and the browser's fallback to body. */
  readonly focusOrigin: RefObject<Element | null>;
  readonly focusPart: RefObject<string | undefined>;
}

export const FrameContext: Context<ShellFrame | null> = createContext<ShellFrame | null>(null);
export const RailContext: Context<AppShellRailPresentation> =
  createContext<AppShellRailPresentation>('rail');

interface HeaderControls {
  readonly navigation: ReactNode;
  readonly inspector: ReactNode;
  readonly floating?: boolean | undefined;
  readonly headerRef?: RefCallback<HTMLDivElement> | undefined;
}

export const HeaderContext: Context<HeaderControls | null> = createContext<HeaderControls | null>(
  null,
);

interface PanelContextValue {
  readonly sheetScroller: HTMLElement | null;
  readonly control: ReactNode;
  readonly hasDockControl?: boolean | undefined;
  readonly name: string;
  readonly presentation: AppShellPresentation | null;
  readonly inspectorSheet?:
    | {
        readonly header: InspectorHeader | null | undefined;
        readonly register: RegisterInspectorAside;
        readonly close: ReactNode;
      }
    | undefined;
}

export const AsideContext: Context<PanelContextValue | null> =
  createContext<PanelContextValue | null>(null);
