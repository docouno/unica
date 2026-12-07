import { createContext, use, useMemo } from 'react';
import type { JSX, ReactNode } from 'react';
import type {
  ComponentDefaultAxes,
  IconSize,
  LinkSize,
  UnicaComponentDefaults,
} from './defaults.js';
import type { BuiltinIconAdapterName, IconAdapter } from './glyph.js';
import { IconAdapterContext } from './icon-adapter.js';
import { LocaleContext, UnicaMessagesProvider } from './messages.js';
import type { UnicaMessages } from './messages.js';
import { PortalContext } from './portal-context.js';
import type { ScrollbarBehavior, ThemeConfig, ThemePreset } from './themes.js';
import { useAutoHideScrollbars } from './useAutoHideScrollbars.js';

export type { ComponentDefaultAxes, UnicaComponentDefaults } from './defaults.js';
export type { MessageOverrides, UnicaMessages } from './messages.js';
export type { ScrollbarBehavior, ThemeConfig } from './themes.js';

export interface UnicaProviderProps {
  readonly children: ReactNode;
  readonly theme?: ThemePreset | ThemeConfig | undefined;
  readonly overrides?: UnicaComponentDefaults | undefined;
  readonly portalContainer?: HTMLElement | null | undefined;
  readonly iconAdapter?: BuiltinIconAdapterName | IconAdapter | undefined;
  readonly locale?: string | undefined;
  readonly messages?: UnicaMessages | undefined;
  readonly scrollbars?: ScrollbarBehavior | undefined;
}

interface UnicaInternalScope {
  readonly preset: ThemePreset;
  readonly themeIconSize: IconSize | undefined;
  readonly themeLinkSize: LinkSize | undefined;
  readonly themeScrollbars: ScrollbarBehavior | undefined;
  readonly overrideIconSize: IconSize | undefined;
  readonly overrideLinkSize: LinkSize | undefined;
  readonly scrollbars: ScrollbarBehavior | undefined;
}

const DEFAULT_SCOPE: UnicaInternalScope = /* @__PURE__ */ Object.freeze({
  preset: 'soft-dark',
  themeIconSize: undefined,
  themeLinkSize: undefined,
  themeScrollbars: undefined,
  overrideIconSize: undefined,
  overrideLinkSize: undefined,
  scrollbars: undefined,
});

// Read only by nested UnicaProvider instances so leaf components never subscribe to unrelated scopes.
const UnicaInternalScopeContext = /* @__PURE__ */ createContext<UnicaInternalScope>(DEFAULT_SCOPE);
const ThemePresetContext = /* @__PURE__ */ createContext<ThemePreset>('soft-dark');
const IconDefaultsContext = /* @__PURE__ */ createContext<IconSize | undefined>(undefined);
const LinkDefaultsContext = /* @__PURE__ */ createContext<LinkSize | undefined>(undefined);

/**
 * Wrapper-less root and scope provider for Unica structural defaults, portal containers,
 * icon adapters, locale, and localized messages. Renders `children` directly without emitting DOM nodes.
 */
export function UnicaProvider({
  children,
  theme,
  overrides,
  portalContainer,
  iconAdapter,
  locale,
  messages,
  scrollbars,
}: UnicaProviderProps): JSX.Element {
  const parentScope = use(UnicaInternalScopeContext);
  const parentPortal = use(PortalContext);
  const parentIconAdapter = use(IconAdapterContext);
  const parentLocale = use(LocaleContext);

  const preset: ThemePreset =
    theme === undefined ? parentScope.preset : typeof theme === 'string' ? theme : theme.preset;
  const themeIconSize: IconSize | undefined =
    theme === undefined
      ? parentScope.themeIconSize
      : typeof theme === 'string'
        ? undefined
        : theme.defaults?.Icon?.size;
  const themeLinkSize: LinkSize | undefined =
    theme === undefined
      ? parentScope.themeLinkSize
      : typeof theme === 'string'
        ? undefined
        : theme.defaults?.Link?.size;
  const themeScrollbars: ScrollbarBehavior | undefined =
    theme === undefined
      ? parentScope.themeScrollbars
      : typeof theme === 'string'
        ? undefined
        : theme.scrollbars;

  const overrideIconSize: IconSize | undefined =
    overrides?.Icon?.size ?? parentScope.overrideIconSize;
  const overrideLinkSize: LinkSize | undefined =
    overrides?.Link?.size ?? parentScope.overrideLinkSize;
  const ownScrollbars: ScrollbarBehavior | undefined = scrollbars ?? parentScope.scrollbars;

  const scope = useMemo<UnicaInternalScope>(() => {
    if (
      preset === parentScope.preset &&
      themeIconSize === parentScope.themeIconSize &&
      themeLinkSize === parentScope.themeLinkSize &&
      themeScrollbars === parentScope.themeScrollbars &&
      overrideIconSize === parentScope.overrideIconSize &&
      overrideLinkSize === parentScope.overrideLinkSize &&
      ownScrollbars === parentScope.scrollbars
    ) {
      return parentScope;
    }
    return {
      preset,
      themeIconSize,
      themeLinkSize,
      themeScrollbars,
      overrideIconSize,
      overrideLinkSize,
      scrollbars: ownScrollbars,
    };
  }, [
    parentScope,
    preset,
    themeIconSize,
    themeLinkSize,
    themeScrollbars,
    overrideIconSize,
    overrideLinkSize,
    ownScrollbars,
  ]);

  const resolvedIconSize = overrideIconSize ?? themeIconSize;
  const resolvedLinkSize = overrideLinkSize ?? themeLinkSize;
  const resolvedScrollbars: ScrollbarBehavior = ownScrollbars ?? themeScrollbars ?? 'always';
  const resolvedPortal = portalContainer === undefined ? parentPortal : portalContainer;
  const resolvedAdapter = iconAdapter === undefined ? parentIconAdapter : iconAdapter;
  const resolvedLocale = locale === undefined ? parentLocale : locale;

  useAutoHideScrollbars(resolvedScrollbars === 'auto-hide');

  // Always render split contexts in a fixed order so toggling optional props never remounts children.
  return (
    <UnicaInternalScopeContext value={scope}>
      <ThemePresetContext value={preset}>
        <IconDefaultsContext value={resolvedIconSize}>
          <LinkDefaultsContext value={resolvedLinkSize}>
            <PortalContext value={resolvedPortal}>
              <IconAdapterContext value={resolvedAdapter}>
                <LocaleContext value={resolvedLocale}>
                  <UnicaMessagesProvider messages={messages}>{children}</UnicaMessagesProvider>
                </LocaleContext>
              </IconAdapterContext>
            </PortalContext>
          </LinkDefaultsContext>
        </IconDefaultsContext>
      </ThemePresetContext>
    </UnicaInternalScopeContext>
  );
}

interface DefaultInputs<Value> {
  readonly instance?: Value | undefined;
  readonly group?: Value | undefined;
  readonly builtIn: Value;
}

export function useComponentDefaults<
  Family extends keyof ComponentDefaultAxes,
  Axis extends keyof ComponentDefaultAxes[Family],
>(
  family: Family,
  axis: Axis,
  { instance, group, builtIn }: DefaultInputs<ComponentDefaultAxes[Family][Axis]>,
): ComponentDefaultAxes[Family][Axis] {
  if (instance !== undefined) {
    return instance;
  }
  if (group !== undefined) {
    return group;
  }

  let resolved: ComponentDefaultAxes[Family][Axis] | undefined;
  if (family === 'Icon' && axis === 'size') {
    resolved = use(IconDefaultsContext) as ComponentDefaultAxes[Family][Axis] | undefined;
  } else if (family === 'Link' && axis === 'size') {
    resolved = use(LinkDefaultsContext) as ComponentDefaultAxes[Family][Axis] | undefined;
  }
  return resolved === undefined ? builtIn : resolved;
}
