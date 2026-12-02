import type { ComponentPropsWithRef, ReactNode, Ref } from 'react';

export type AppShellPanel = 'navigation' | 'inspector';
export type AppShellPresentation = 'dock-open' | 'dock-collapsed' | 'drawer-open' | 'drawer-closed';
export type AppShellRailPresentation = 'rail' | 'navigation';

export interface AppShellMessages {
  readonly skipToContent: string;
  readonly canvas: string;
  readonly navigation: string;
  readonly inspector: string;
  readonly workspaceSections: string;
  readonly showNavigation: string;
  readonly hideNavigation: string;
  readonly showInspector: string;
  readonly hideInspector: string;
  readonly closeNavigation: string;
  readonly closeInspector: string;
}

export interface AppShellProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly topRail?: ReactNode | undefined;
  readonly leftRail?: ReactNode | undefined;
  readonly scrollMode?: 'document' | 'contained' | undefined;
  readonly messages?: Partial<AppShellMessages> | undefined;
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

export interface AppShellStageProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly navigation?: ReactNode | undefined;
  readonly inspector?: ReactNode | undefined;
  readonly header?: ReactNode | undefined;
  readonly subbar?: ReactNode | undefined;
  readonly canvasAs?: 'main' | 'section' | undefined;
  readonly canvasLabel?: string | undefined;
  readonly canvasRef?: Ref<HTMLElement> | undefined;
  readonly navigationKey?: string | number | undefined;
  readonly navigationCollapsed?: boolean | undefined;
  readonly defaultNavigationCollapsed?: boolean | undefined;
  readonly onNavigationCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  readonly inspectorCollapsed?: boolean | undefined;
  readonly defaultInspectorCollapsed?: boolean | undefined;
  readonly onInspectorCollapsedChange?: ((collapsed: boolean) => void) | undefined;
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
  readonly onPresentationChange?: ((mode: AppShellPresentation) => void) | undefined;
}

export interface AppShellHeaderProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly actions?: ReactNode | undefined;
}

export type AppShellSubbarProps = AppShellHeaderProps;
