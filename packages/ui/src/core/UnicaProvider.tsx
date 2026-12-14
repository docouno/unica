import { createContext, use, useMemo } from 'react';
import type { JSX, ReactNode } from 'react';
import { DEFAULT_BUTTON_SIZE } from './defaults.js';
import type {
  ButtonSize,
  ComponentDefaultAxes,
  IconButtonSize,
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
  readonly themeButtonSize: ButtonSize | undefined;
  readonly themeIconButtonSize: IconButtonSize | undefined;
  readonly themeIconSize: IconSize | undefined;
  readonly themeLinkSize: LinkSize | undefined;
  readonly overrideButtonSize: ButtonSize | undefined;
  readonly overrideIconButtonSize: IconButtonSize | undefined;
  readonly overrideIconSize: IconSize | undefined;
  readonly overrideLinkSize: LinkSize | undefined;
}

const DEFAULT_SCOPE: UnicaInternalScope = /* @__PURE__ */ Object.freeze({
  preset: 'soft-dark',
  themeButtonSize: undefined,
  themeIconButtonSize: undefined,
  themeIconSize: undefined,
  themeLinkSize: undefined,
  overrideButtonSize: undefined,
  overrideIconButtonSize: undefined,
  overrideIconSize: undefined,
  overrideLinkSize: undefined,
});

// Read only by nested UnicaProvider instances so leaf components never subscribe to unrelated scopes.
const UnicaInternalScopeContext = /* @__PURE__ */ createContext<UnicaInternalScope | null>(null);
const ThemePresetContext = /* @__PURE__ */ createContext<ThemePreset>('soft-dark');
const ButtonDefaultsContext = /* @__PURE__ */ createContext<ButtonSize>(DEFAULT_BUTTON_SIZE);
const IconButtonDefaultsContext =
  /* @__PURE__ */ createContext<IconButtonSize>(DEFAULT_BUTTON_SIZE);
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
  const inheritedScope = use(UnicaInternalScopeContext);
  const parentScope = inheritedScope ?? DEFAULT_SCOPE;
  const parentPortal = use(PortalContext);
  const parentIconAdapter = use(IconAdapterContext);
  const parentLocale = use(LocaleContext);

  const preset: ThemePreset =
    theme === undefined ? parentScope.preset : typeof theme === 'string' ? theme : theme.preset;
  const defaults = typeof theme === 'object' ? theme.defaults : undefined;
  const themeButtonSize: ButtonSize | undefined =
    theme === undefined ? parentScope.themeButtonSize : defaults?.Button?.size;
  const themeIconButtonSize: IconButtonSize | undefined =
    theme === undefined ? parentScope.themeIconButtonSize : defaults?.IconButton?.size;
  const themeIconSize: IconSize | undefined =
    theme === undefined ? parentScope.themeIconSize : defaults?.Icon?.size;
  const themeLinkSize: LinkSize | undefined =
    theme === undefined ? parentScope.themeLinkSize : defaults?.Link?.size;
  const overrideButtonSize: ButtonSize | undefined =
    overrides?.Button?.size ?? parentScope.overrideButtonSize;
  const overrideIconButtonSize: IconButtonSize | undefined =
    overrides?.IconButton?.size ?? parentScope.overrideIconButtonSize;
  const overrideIconSize: IconSize | undefined =
    overrides?.Icon?.size ?? parentScope.overrideIconSize;
  const overrideLinkSize: LinkSize | undefined =
    overrides?.Link?.size ?? parentScope.overrideLinkSize;

  const scope = useMemo<UnicaInternalScope>(() => {
    if (
      preset === parentScope.preset &&
      themeButtonSize === parentScope.themeButtonSize &&
      themeIconButtonSize === parentScope.themeIconButtonSize &&
      themeIconSize === parentScope.themeIconSize &&
      themeLinkSize === parentScope.themeLinkSize &&
      overrideButtonSize === parentScope.overrideButtonSize &&
      overrideIconButtonSize === parentScope.overrideIconButtonSize &&
      overrideIconSize === parentScope.overrideIconSize &&
      overrideLinkSize === parentScope.overrideLinkSize
    ) {
      return parentScope;
    }
    return {
      preset,
      themeButtonSize,
      themeIconButtonSize,
      themeIconSize,
      themeLinkSize,
      overrideButtonSize,
      overrideIconButtonSize,
      overrideIconSize,
      overrideLinkSize,
    };
  }, [
    parentScope,
    preset,
    themeButtonSize,
    themeIconButtonSize,
    themeIconSize,
    themeLinkSize,
    overrideButtonSize,
    overrideIconButtonSize,
    overrideIconSize,
    overrideLinkSize,
  ]);

  const resolvedButtonSize = overrideButtonSize ?? themeButtonSize ?? DEFAULT_BUTTON_SIZE;
  const resolvedIconButtonSize =
    overrideIconButtonSize ?? themeIconButtonSize ?? DEFAULT_BUTTON_SIZE;
  const resolvedIconSize = overrideIconSize ?? themeIconSize;
  const resolvedLinkSize = overrideLinkSize ?? themeLinkSize;
  const resolvedPortal = portalContainer === undefined ? parentPortal : portalContainer;
  const resolvedAdapter = iconAdapter === undefined ? parentIconAdapter : iconAdapter;
  const resolvedLocale = locale === undefined ? parentLocale : locale;

  useAutoHideScrollbars(scrollbars, inheritedScope === null);

  // Always render split contexts in a fixed order so toggling optional props never remounts children.
  return (
    <UnicaInternalScopeContext value={scope}>
      <ThemePresetContext value={preset}>
        <ButtonDefaultsContext value={resolvedButtonSize}>
          <IconButtonDefaultsContext value={resolvedIconButtonSize}>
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
          </IconButtonDefaultsContext>
        </ButtonDefaultsContext>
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
  if (family === 'Button' && axis === 'size') {
    resolved = use(ButtonDefaultsContext) as ComponentDefaultAxes[Family][Axis] | undefined;
  } else if (family === 'IconButton' && axis === 'size') {
    resolved = use(IconButtonDefaultsContext) as ComponentDefaultAxes[Family][Axis] | undefined;
  } else if (family === 'Icon' && axis === 'size') {
    resolved = use(IconDefaultsContext) as ComponentDefaultAxes[Family][Axis] | undefined;
  } else if (family === 'Link' && axis === 'size') {
    resolved = use(LinkDefaultsContext) as ComponentDefaultAxes[Family][Axis] | undefined;
  }
  return resolved === undefined ? builtIn : resolved;
}
