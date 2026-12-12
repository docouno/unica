import type { ComponentPropsWithRef, ReactElement, ReactNode, Ref } from 'react';
import type { PanelResizeDetail } from '../../core/adaptivePanelSize.js';
import type { AppShellMessages, MessageOverrides } from '../../core/messages.js';

export type { AppShellMessages } from '../../core/messages.js';

export type AppShellPanel = 'navigation' | 'inspector';
export type AppShellPresentation = 'dock-open' | 'dock-collapsed' | 'drawer-open' | 'drawer-closed';
export type AppShellRailPresentation = 'rail' | 'navigation';
export type AppShellAsideBodyLayout = 'scroll' | 'panes';

export interface AppShellProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly topRail?: ReactNode | undefined;
  readonly leftRail?: ReactNode | undefined;
  readonly scrollMode?: 'document' | 'contained' | undefined;
  readonly messages?: MessageOverrides<AppShellMessages> | undefined;
  readonly children: ReactNode;
}

export interface AppShellTopRailProps extends Omit<
  ComponentPropsWithRef<'header'>,
  'dangerouslySetInnerHTML'
> {
  readonly brand?: ReactNode | undefined;
  readonly actions?: ReactNode | undefined;
}

type RailSlot = ReactNode | ((mode: AppShellRailPresentation) => ReactNode);

export type AppShellLeftRailProps = Omit<
  ComponentPropsWithRef<'nav'>,
  'children' | 'role' | 'dangerouslySetInnerHTML'
> &
  ({ readonly 'aria-label': string } | { readonly 'aria-labelledby': string }) & {
    readonly brand?: ReactNode | undefined;
    readonly children: RailSlot;
    readonly footer?: RailSlot | undefined;
  };

interface AppShellRailItemOptions {
  /** Passive icon or avatar displayed before the label in both presentations. */
  readonly leading: ReactElement;
  readonly label: string;
  readonly shortcut?: string | undefined;
  readonly active?: boolean | undefined;
  readonly badge?: ReactNode | undefined;
  readonly disabled?: boolean | undefined;
  readonly mode?: AppShellRailPresentation | undefined;
  readonly tooltipSide?: 'start' | 'end' | undefined;
}

type RailItemNativeHost = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'disabled' | 'dangerouslySetInnerHTML'
> & {
  readonly asChild?: false | undefined;
  readonly children?: never;
};

type RailItemSlotHost = Omit<ComponentPropsWithRef<'a'>, 'children' | 'dangerouslySetInnerHTML'> & {
  readonly asChild: true;
  readonly children: ReactElement;
};

export type AppShellRailItemProps = AppShellRailItemOptions &
  (RailItemNativeHost | RailItemSlotHost);

export interface AppShellStageProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly navigation?: ReactNode | undefined;
  readonly inspector?: ReactNode | undefined;
  readonly header?: ReactNode | undefined;
  readonly subbar?: ReactNode | undefined;
  readonly floatingHeader?: boolean | undefined;
  readonly canvasAs?: 'main' | 'section' | undefined;
  readonly canvasLabel?: string | undefined;
  readonly canvasRef?: Ref<HTMLElement> | undefined;
  readonly navigationKey?: string | number | undefined;
  readonly navigationCollapsed?: boolean | undefined;
  readonly defaultNavigationCollapsed?: boolean | undefined;
  readonly onNavigationCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  readonly navigationResizable?: boolean | undefined;
  readonly navigationWidth?: number | undefined;
  readonly defaultNavigationWidth?: number | undefined;
  readonly navigationMinWidth?: number | undefined;
  readonly navigationMaxWidth?: number | undefined;
  readonly onNavigationWidthChange?:
    ((width: number, detail: PanelResizeDetail) => void) | undefined;
  readonly onNavigationResizeEnd?: ((width: number, detail: PanelResizeDetail) => void) | undefined;
  readonly inspectorCollapsed?: boolean | undefined;
  readonly defaultInspectorCollapsed?: boolean | undefined;
  readonly onInspectorCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  readonly inspectorResizable?: boolean | undefined;
  readonly inspectorWidth?: number | undefined;
  readonly defaultInspectorWidth?: number | undefined;
  readonly inspectorMinWidth?: number | undefined;
  readonly inspectorMaxWidth?: number | undefined;
  readonly onInspectorWidthChange?:
    ((width: number, detail: PanelResizeDetail) => void) | undefined;
  readonly onInspectorResizeEnd?: ((width: number, detail: PanelResizeDetail) => void) | undefined;
  readonly compactPanel?: AppShellPanel | null | undefined;
  readonly onCompactPanelChange?: ((panel: AppShellPanel | null) => void) | undefined;
}

export interface AppShellAsideProps extends Omit<
  ComponentPropsWithRef<'aside'>,
  'title' | 'dangerouslySetInnerHTML'
> {
  readonly title?: ReactNode | undefined;
  readonly leading?: ReactNode | undefined;
  readonly actions?: ReactNode | undefined;
  readonly footer?: ReactNode | undefined;
  readonly floatingHeader?: boolean | undefined;
  readonly bodyLayout?: AppShellAsideBodyLayout | undefined;
  readonly onPresentationChange?: ((mode: AppShellPresentation) => void) | undefined;
}

export type AppShellPaneProps = Omit<AppShellAsideProps, 'bodyLayout' | 'onPresentationChange'>;

export interface AppShellHeaderProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly actions?: ReactNode | undefined;
}

export type AppShellSubbarProps = AppShellHeaderProps;
