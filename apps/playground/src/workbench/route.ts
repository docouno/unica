import { componentCompositions, componentStates } from './schema.js';
import type {
  InspectorTab,
  StatesMode,
  SurfaceMode,
  TextDirection,
  TextScale,
  ViewportSize,
  WorkbenchConfig,
  WorkbenchTabDefinition,
  WorkbenchTheme,
} from './types.js';

export const DEFAULT_COMPONENT_TABS: readonly WorkbenchTabDefinition[] = [
  { id: 'playground', label: 'Playground', kind: 'playground' },
  { id: 'states', label: 'States', kind: 'states' },
  { id: 'compositions', label: 'Compositions', kind: 'compositions' },
  { id: 'usage', label: 'Usage', kind: 'usage' },
];

export const tabs = ['playground', 'states', 'compositions', 'usage'] as const;
export const schemes = ['dark', 'light', 'both'] as const;
export const viewports = ['auto', 360, 768, 1280, 1440] as const;
export const surfaces = ['auto', 'base', 'overlay'] as const;

export function resolveComponentTabs(config: WorkbenchConfig): readonly WorkbenchTabDefinition[] {
  return config.componentTabs?.length ? config.componentTabs : DEFAULT_COMPONENT_TABS;
}

export function findComponentTab(
  config: WorkbenchConfig,
  id: string,
): WorkbenchTabDefinition | undefined {
  return resolveComponentTabs(config).find((tab) => tab.id === id);
}

export interface WorkbenchRoute {
  readonly item: string;
  readonly tab: InspectorTab;
  readonly family: string;
  readonly scheme: (typeof schemes)[number];
  readonly solo: string | undefined;
  readonly slice: string | undefined;
  readonly mode: StatesMode;
  readonly block: string | undefined;
  readonly surface: SurfaceMode;
  readonly vp: ViewportSize;
  readonly scale: TextScale;
  readonly dir: TextDirection;
  readonly bounds: boolean;
  readonly raw: boolean;
  readonly freeze: boolean;
}

export function selectThemes(
  themes: readonly WorkbenchTheme[],
  family: WorkbenchRoute['family'],
  scheme: WorkbenchRoute['scheme'],
): WorkbenchTheme[] {
  return themes.filter(
    (theme) =>
      (family === 'all' || theme.family === family) &&
      (scheme === 'both' || theme.colorScheme === scheme),
  );
}

export function selectRouteThemes(
  themes: readonly WorkbenchTheme[],
  route: Pick<WorkbenchRoute, 'family' | 'scheme' | 'solo'>,
): WorkbenchTheme[] {
  if (route.solo) {
    const match = themes.find((theme) => theme.id === route.solo);
    if (match) {
      return [match];
    }
  }
  return selectThemes(themes, route.family, route.scheme);
}

export function parseStatesMode(modeParam: string | null): StatesMode {
  if (modeParam === 'pairwise' || modeParam === 'full' || modeParam === 'slice') {
    return modeParam;
  }
  return 'overview';
}

function defaultThemeForItem(config: WorkbenchConfig, item: string): WorkbenchTheme | undefined {
  const themeId = config.components.find((component) => component.id === item)?.preview
    ?.defaultTheme;
  return config.themes.find((theme) => theme.id === themeId);
}

export function readRoute(search: string, config: WorkbenchConfig): WorkbenchRoute {
  const params = new URLSearchParams(search);
  const item = params.get('item') ?? config.components[0]?.id ?? config.scenes[0]?.id ?? '';
  const component = config.components.find((entry) => entry.id === item);
  const scene = config.scenes.find((entry) => entry.id === item);

  const soloParam = params.get('solo');
  const solo =
    soloParam !== null && config.themes.some((theme) => theme.id === soloParam)
      ? soloParam
      : undefined;

  const defaultTheme =
    !solo && !params.has('family') && !params.has('scheme')
      ? defaultThemeForItem(config, item)
      : undefined;
  const familyParam = params.get('family');
  const family =
    !solo && familyParam !== null && config.themes.some((theme) => theme.family === familyParam)
      ? familyParam
      : (defaultTheme?.family ?? 'all');
  const schemeParam = params.get('scheme');
  const scheme =
    !solo &&
    (schemeParam === 'dark' || schemeParam === 'light') &&
    selectThemes(config.themes, family, schemeParam).length
      ? schemeParam
      : (defaultTheme?.colorScheme ?? 'both');

  const componentTabs = resolveComponentTabs(config);
  const defaultTab = componentTabs[0]!;
  const tabParam = params.get('tab');
  const requestedMode = parseStatesMode(params.get('mode'));
  const sliceParam = params.get('slice');
  const requestedSlice =
    component && sliceParam && componentStates(component).some((entry) => entry.id === sliceParam)
      ? sliceParam
      : undefined;
  let resolvedTab = defaultTab;
  if (component) {
    if (tabParam !== null) {
      resolvedTab = findComponentTab(config, tabParam) ?? defaultTab;
    } else if (requestedSlice || requestedMode !== 'overview') {
      resolvedTab = componentTabs.find((entry) => entry.kind === 'states') ?? defaultTab;
    }
  }

  const blockParam = params.get('block');
  const availableBlocks =
    resolvedTab.kind === 'states'
      ? component?.cases
      : resolvedTab.kind === 'compositions' && component
        ? componentCompositions(component)
        : undefined;
  const block = availableBlocks?.find((entry) => entry.id === blockParam)?.id;
  const slice = resolvedTab.kind === 'states' ? requestedSlice : undefined;
  const mode = resolvedTab.kind === 'states' && component ? requestedMode : 'overview';

  return {
    item,
    tab: resolvedTab.id,
    family,
    scheme,
    solo,
    slice,
    mode,
    block: slice || mode !== 'overview' ? undefined : block,
    surface: surfaces.find((surface) => surface === params.get('surface')) ?? 'auto',
    vp: viewports.find((vp) => String(vp) === params.get('vp')) ?? scene?.defaultViewport ?? 'auto',
    scale: params.get('scale') === '120' ? 120 : 100,
    dir: params.get('dir') === 'rtl' ? 'rtl' : 'ltr',
    bounds: Boolean(component && params.get('bounds') === '1'),
    raw: params.get('raw') === '1',
    freeze: params.get('freeze') === '1',
  };
}

export function routeSearch(
  route: WorkbenchRoute,
  config: WorkbenchConfig,
  contentSearch?: string,
): string {
  const params = new URLSearchParams();
  const componentTabs = resolveComponentTabs(config);
  const defaultTabId = componentTabs[0]!.id;
  const activeTab = findComponentTab(config, route.tab);
  const defaultViewport =
    config.scenes.find((scene) => scene.id === route.item)?.defaultViewport ?? 'auto';
  if (route.item || config.components.length || config.scenes.length) {
    params.set('item', route.item);
  }
  if (route.tab !== defaultTabId) {
    params.set('tab', route.tab);
  }
  const validSolo =
    route.solo && config.themes.some((theme) => theme.id === route.solo) ? route.solo : undefined;
  const defaultTheme = defaultThemeForItem(config, route.item);
  if (validSolo) {
    params.set('solo', validSolo);
  } else if (route.family !== defaultTheme?.family || route.scheme !== defaultTheme?.colorScheme) {
    if (route.family !== 'all') {
      params.set('family', route.family);
    }
    if (route.scheme !== 'both') {
      params.set('scheme', route.scheme);
    }
    if (defaultTheme && route.family === 'all' && route.scheme === 'both') {
      params.set('family', 'all');
    }
  }
  if (activeTab?.kind === 'states' && route.slice) {
    params.set('slice', route.slice);
  }
  if (activeTab?.kind === 'states' && route.mode !== 'overview') {
    params.set('mode', route.mode);
  }
  if ((activeTab?.kind === 'states' || activeTab?.kind === 'compositions') && route.block) {
    params.set('block', route.block);
  }
  if (route.surface !== 'auto') {
    params.set('surface', route.surface);
  }
  if (route.vp !== defaultViewport) {
    params.set('vp', String(route.vp));
  }
  if (route.scale !== 100) {
    params.set('scale', String(route.scale));
  }
  if (route.dir !== 'ltr') {
    params.set('dir', route.dir);
  }
  if (route.bounds) {
    params.set('bounds', '1');
  }
  if (route.raw) {
    params.set('raw', '1');
  }
  if (route.freeze) {
    params.set('freeze', '1');
  }
  if (contentSearch) {
    for (const [key, value] of new URLSearchParams(contentSearch)) {
      if (!Object.hasOwn(route, key)) {
        params.append(key, value);
      }
    }
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function routeHref(
  current: WorkbenchRoute,
  next: WorkbenchRoute,
  config: WorkbenchConfig,
  location: Pick<Location, 'pathname' | 'search' | 'hash'>,
): string {
  const sameContent =
    current.item === next.item &&
    current.tab === next.tab &&
    current.block === next.block &&
    current.slice === next.slice &&
    current.mode === next.mode;
  const search = routeSearch(next, config, sameContent ? location.search : undefined);
  return `${location.pathname}${search}${sameContent ? location.hash : ''}`;
}

export function fragmentTarget(hash: string): HTMLElement | null {
  if (!hash) {
    return null;
  }
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // A literal percent is valid in an element ID.
  }
  return document.getElementById(id);
}

/** pushState updates the URL before React mounts the addressed view. */
export function scrollToFragment(hash: string, behavior: ScrollBehavior = 'auto'): void {
  const target = fragmentTarget(hash);
  if (target) {
    const reduced =
      behavior === 'smooth' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.focus({ preventScroll: true });
    target.scrollIntoView?.({ block: 'start', behavior: reduced ? 'auto' : behavior });
  }
}

export function patchRoute(
  current: WorkbenchRoute,
  patch: Partial<WorkbenchRoute>,
  config: WorkbenchConfig,
): WorkbenchRoute {
  const componentTabs = resolveComponentTabs(config);
  const defaultTabId = componentTabs[0]!.id;
  const statesTab = componentTabs.find((entry) => entry.kind === 'states');

  let effectiveTab = patch.tab;
  if (
    effectiveTab === undefined &&
    statesTab &&
    (patch.slice !== undefined || (patch.mode !== undefined && patch.mode !== 'overview'))
  ) {
    effectiveTab = statesTab.id;
  }

  const clearsSolo =
    patch.solo === undefined &&
    (patch.family !== undefined ||
      patch.scheme !== undefined ||
      (patch.item !== undefined && patch.item !== current.item) ||
      (effectiveTab !== undefined && effectiveTab !== current.tab));
  const normalizedPatch: Partial<WorkbenchRoute> = {
    ...patch,
    ...(effectiveTab !== undefined ? { tab: effectiveTab } : {}),
    ...(clearsSolo ? { solo: undefined } : {}),
  };

  const next =
    normalizedPatch.item !== undefined && normalizedPatch.item !== current.item
      ? {
          ...current,
          tab: defaultTabId,
          solo: undefined,
          mode: 'overview' as const,
          block: undefined,
          slice: undefined,
          surface: 'auto' as const,
          vp:
            config.scenes.find((scene) => scene.id === normalizedPatch.item)?.defaultViewport ??
            'auto',
          ...normalizedPatch,
        }
      : {
          ...current,
          ...(normalizedPatch.tab && normalizedPatch.tab !== current.tab
            ? { solo: undefined, block: undefined, slice: undefined, mode: 'overview' as const }
            : {}),
          ...(normalizedPatch.block !== undefined ? { slice: undefined } : {}),
          ...(normalizedPatch.slice !== undefined ? { block: undefined } : {}),
          ...normalizedPatch,
        };
  return readRoute(routeSearch(next, config), config);
}
