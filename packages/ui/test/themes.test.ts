import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { THEME_PRESETS } from '../src/index.js';

function parsePresetBlock(css: string, presetId: string): Map<string, string> {
  const escaped = presetId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^\\s*(?::root,\\s*)?\\[data-theme='${escaped}'\\]\\s*\\{([^}]*)\\}`, 'm');
  const match = re.exec(css);
  const body = match?.[1];
  if (body === undefined) {
    throw new Error(`Missing [data-theme='${presetId}'] block`);
  }
  const props = new Map<string, string>();
  for (const line of body.split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) {
      continue;
    }
    const key = line.slice(0, idx).trim();
    const val = line
      .slice(idx + 1)
      .replace(/;\s*$/, '')
      .trim();
    if (key) {
      props.set(key, val);
    }
  }
  return props;
}

it('exports all 6 canonical theme presets with symmetric, self-contained CSS token cascades', async () => {
  expect(THEME_PRESETS.map((preset) => preset.id)).toEqual([
    'soft-dark',
    'soft-light',
    'frost-dark',
    'frost-light',
    'pixel-dark',
    'pixel-light',
  ]);

  const css = await readFile(resolve(import.meta.dirname, '../src/styles.css'), 'utf8');
  expect(css).toMatch(/^@layer unica\.base, unica\.tokens, unica\.components, unica\.utilities;/);

  const declaredVars = new Set<string>();
  for (const m of css.matchAll(/^\s*(--[a-zA-Z0-9_-]+)\s*:/gm)) {
    const name = m[1];
    if (name !== undefined) {
      declaredVars.add(name);
    }
  }

  for (const m of css.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
    const refName = m[1];
    if (refName !== undefined) {
      expect(declaredVars.has(refName), `Unresolved CSS variable reference ${refName}`).toBe(true);
    }
  }

  for (const requiredToken of [
    '--fg-on-accent',
    '--fg-on-neutral',
    '--fg-on-info',
    '--fg-on-success',
    '--fg-on-warning',
    '--fg-on-danger',
    '--neutral-solid',
    '--neutral-solid-hover',
    '--neutral-solid-active',
    '--neutral-soft-bg',
    '--neutral-hover-bg',
    '--neutral-hover-fg',
    '--neutral-soft-fg',
    '--neutral-border',
    '--neutral-signal',
    '--radius-circular',
    '--radius-full',
    '--z-content',
    '--z-sticky',
    '--space-0',
    '--space-64',
    '--container-s',
    '--container-m',
    '--container-l',
  ]) {
    expect(declaredVars.has(requiredToken), `Missing ${requiredToken} in styles.css`).toBe(true);
  }

  for (const removedToken of [
    '--space-xs',
    '--space-s',
    '--space-m',
    '--space-l',
    '--space-xl',
    '--size-s-padding-square',
    '--size-m-padding-square',
    '--size-l-padding-square',
    '--auth-stage-aura',
  ]) {
    expect(declaredVars.has(removedToken), `Removed token ${removedToken} still declared`).toBe(
      false,
    );
  }

  let baselineKeys: string[] | null = null;
  for (const preset of THEME_PRESETS) {
    const props = parsePresetBlock(css, preset.id);
    expect(props.get('color-scheme')).toBe(preset.colorScheme);
    expect(props.get('--radius-factor')).toBe(String(preset.radiusFactor));

    const customKeys = [...props.keys()].filter((k) => k.startsWith('--')).sort();
    expect(customKeys.length).toBeGreaterThanOrEqual(115);
    if (baselineKeys === null) {
      baselineKeys = customKeys;
    } else {
      expect(customKeys, `Preset ${preset.id} custom property set drifted`).toEqual(baselineKeys);
    }
  }

  expect(css).toMatch(/:root,\s*\[data-theme\],\s*\[data-surface='base'\] \{/);
  expect(css).toMatch(/\[data-surface='overlay'\] \{/);
  expect(css).toMatch(
    /:root,\s*\[data-theme\] \{\s*--radius-xs: calc\(4px \* var\(--radius-factor\)\);/,
  );
  expect(css).toMatch(/:root,\s*\[data-theme\],\s*\[data-text-scale\] \{/);
});

interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

function parseColor(raw: string): RgbColor {
  const value = raw.trim();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    if (hex.length === 6) {
      return {
        r: Number.parseInt(hex.slice(0, 2), 16),
        g: Number.parseInt(hex.slice(2, 4), 16),
        b: Number.parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
  }
  const rgbMatch = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([0-9.]+)\s*)?\)$/.exec(value);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
      a: rgbMatch[4] === undefined ? 1 : Number(rgbMatch[4]),
    };
  }
  throw new Error(`Unsupported color literal: ${raw}`);
}

function compositeOver(fg: RgbColor, bg: RgbColor): RgbColor {
  return {
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  };
}

function luminance(color: RgbColor): number {
  const channel = (value: number): number => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function contrast(a: RgbColor, b: RgbColor): number {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function resolveColorToken(props: ReadonlyMap<string, string>, token: string): RgbColor {
  let current = props.get(token);
  let guard = 0;
  while (current !== undefined && current.startsWith('var(') && guard < 8) {
    const ref = /^var\(\s*(--[a-zA-Z0-9_-]+)/.exec(current)?.[1];
    current = ref ? props.get(ref) : undefined;
    guard += 1;
  }
  if (current === undefined) {
    throw new Error(`Missing color token ${token}`);
  }
  return parseColor(current);
}

it('provides six distinct categorical fills with at least 3:1 contrast on every chart ground', async () => {
  const css = await readFile(resolve(import.meta.dirname, '../src/styles.css'), 'utf8');

  for (const preset of THEME_PRESETS) {
    const props = parsePresetBlock(css, preset.id);
    const fills = Array.from({ length: 6 }, (_, index) =>
      resolveColorToken(props, `--series-${index + 1}`),
    );
    expect(new Set(fills.map(({ r, g, b }) => `${r},${g},${b}`)).size).toBe(6);
    for (const ground of ['--bg-canvas', '--bg-surface', '--bg-surface-raised']) {
      const backdrop = resolveColorToken(props, ground);
      expect(backdrop.a, `${preset.id} ${ground}`).toBe(1);
      fills.forEach((fill, index) => {
        expect(fill.a, `${preset.id} --series-${index + 1}`).toBe(1);
        const pair = `${preset.id} series ${index + 1} on ${ground}`;
        expect(contrast(fill, backdrop), pair).toBeGreaterThanOrEqual(3);
      });
    }

    for (const level of ['s', 'm', 'l']) {
      expect(props.get(`--shadow-${level}`), `${preset.id} --shadow-${level}`).toBeTruthy();
    }
  }
});

it('preserves monotonic surface elevation and WCAG 2.1 contrast across all 6 presets', async () => {
  const css = await readFile(resolve(import.meta.dirname, '../src/styles.css'), 'utf8');

  const pairs: readonly [string, string, number, string?][] = [
    ['--fg-primary', '--bg-canvas', 7],
    ['--fg-secondary', '--bg-surface', 4.5],
    ['--fg-muted', '--bg-surface', 4.5],
    ['--fg-on-accent', '--accent-solid', 4.5],
    ['--fg-on-neutral', '--neutral-solid', 4.5],
    ['--fg-on-info', '--status-info-solid', 4.5],
    ['--fg-on-success', '--status-success-solid', 4.5],
    ['--fg-on-warning', '--status-warning-solid', 4.5],
    ['--fg-on-danger', '--status-danger-solid', 4.5],
    ['--accent-soft-fg', '--accent-soft-bg', 4.5, '--bg-surface'],
    ['--status-info-soft-fg', '--status-info-soft-bg', 4.5, '--bg-surface'],
    ['--status-success-soft-fg', '--status-success-soft-bg', 4.5, '--bg-surface'],
    ['--status-warning-soft-fg', '--status-warning-soft-bg', 4.5, '--bg-surface'],
    ['--status-danger-soft-fg', '--status-danger-soft-bg', 4.5, '--bg-surface'],
    ['--_switch-thumb-bg', '--_switch-track-on', 3],
  ];

  for (const preset of THEME_PRESETS) {
    const props = parsePresetBlock(css, preset.id);
    for (const [fgToken, bgToken, minRatio, backdropToken] of pairs) {
      const fg = resolveColorToken(props, fgToken);
      const rawBg = resolveColorToken(props, bgToken);
      const bg =
        rawBg.a < 1 && backdropToken
          ? compositeOver(rawBg, resolveColorToken(props, backdropToken))
          : rawBg;
      const ratio = contrast(fg.a < 1 ? compositeOver(fg, bg) : fg, bg);
      expect(
        ratio,
        `${preset.id}: ${fgToken} over ${bgToken} contrast ${ratio.toFixed(2)} < ${minRatio}`,
      ).toBeGreaterThanOrEqual(minRatio);
    }

    if (preset.colorScheme === 'dark') {
      const ladder = [
        '--bg-shell',
        '--bg-aside',
        '--bg-canvas',
        '--bg-surface-subtle',
        '--bg-surface',
        '--bg-surface-raised',
      ].map((token) => luminance(resolveColorToken(props, token)));
      for (let i = 1; i < ladder.length; i += 1) {
        expect(
          ladder[i],
          `${preset.id}: dark surface ladder must increase monotonically at step ${i}`,
        ).toBeGreaterThan(ladder[i - 1]!);
      }
    }
  }
});
