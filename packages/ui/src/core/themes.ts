import type { UnicaComponentDefaults } from './defaults.js';

export type ThemePreset =
  'soft-dark' | 'soft-light' | 'frost-dark' | 'frost-light' | 'pixel-dark' | 'pixel-light';

export type ScrollbarBehavior = 'always' | 'auto-hide';

export interface ThemeConfig {
  readonly preset: ThemePreset;
  readonly defaults?: UnicaComponentDefaults | undefined;
  readonly scrollbars?: ScrollbarBehavior | undefined;
}

export interface UnicaRootAttributes {
  readonly 'data-theme'?: ThemePreset | undefined;
  readonly 'data-unica-scrollbars'?: 'auto-hide' | undefined;
}

/**
 * Returns DOM root attributes for synchronizing a CSS theme preset and scrollbar
 * visibility mode with `UnicaProvider`. Omitting options returns an empty object.
 */
export function getUnicaRootProps(options?: {
  readonly theme?: ThemePreset | ThemeConfig | undefined;
  readonly scrollbars?: ScrollbarBehavior | undefined;
}): UnicaRootAttributes {
  const theme = options?.theme;
  const themeScrollbars =
    theme !== undefined && typeof theme !== 'string' ? theme.scrollbars : undefined;
  const resolvedScrollbars = options?.scrollbars ?? themeScrollbars;
  const attrs: { 'data-theme'?: ThemePreset; 'data-unica-scrollbars'?: 'auto-hide' } = {};

  if (theme !== undefined) {
    attrs['data-theme'] = typeof theme === 'string' ? theme : theme.preset;
  }
  if (resolvedScrollbars === 'auto-hide') {
    attrs['data-unica-scrollbars'] = 'auto-hide';
  }
  return attrs;
}

export interface ThemePresetMeta {
  readonly id: ThemePreset;
  readonly label: string;
  readonly family: 'Soft' | 'Frost' | 'Pixel';
  readonly colorScheme: 'dark' | 'light';
  readonly radiusFactor: 0 | 1;
  readonly meta: string;
}

export const THEME_PRESETS: readonly ThemePresetMeta[] = [
  {
    id: 'soft-dark',
    label: 'Soft · Dark',
    family: 'Soft',
    colorScheme: 'dark',
    radiusFactor: 1,
    meta: 'Inter · R1 · Matte',
  },
  {
    id: 'soft-light',
    label: 'Soft · Light',
    family: 'Soft',
    colorScheme: 'light',
    radiusFactor: 1,
    meta: 'Inter · R1 · Vellum',
  },
  {
    id: 'frost-dark',
    label: 'Frost · Dark',
    family: 'Frost',
    colorScheme: 'dark',
    radiusFactor: 1,
    meta: 'Inter · R1 · Glass',
  },
  {
    id: 'frost-light',
    label: 'Frost · Light',
    family: 'Frost',
    colorScheme: 'light',
    radiusFactor: 1,
    meta: 'Inter · R1 · Alabaster',
  },
  {
    id: 'pixel-dark',
    label: 'Pixel · Dark',
    family: 'Pixel',
    colorScheme: 'dark',
    radiusFactor: 0,
    meta: 'JB Mono · R0 · Phosphor',
  },
  {
    id: 'pixel-light',
    label: 'Pixel · Light',
    family: 'Pixel',
    colorScheme: 'light',
    radiusFactor: 0,
    meta: 'JB Mono · R0 · Drafting',
  },
];
