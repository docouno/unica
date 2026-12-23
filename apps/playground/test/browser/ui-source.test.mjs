// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { uiSource } from './ui-source.mjs';

it('serves a facade for each direct UI import and leaves query copies and SSR to Vite', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'ui-source-test-'));
  try {
    const root = join(temp, 'apps/playground');
    const ui = join(temp, 'packages/ui/src');
    mkdirSync(root, { recursive: true });
    mkdirSync(ui, { recursive: true });
    const files = ['js', 'jsx', 'mjs', 'ts', 'tsx', 'mts'].map((ext) => `probe-${ext}.${ext}`);
    const exports = files.map((name, i) => {
      writeFileSync(join(ui, name), 'export const key = {};');
      return `export { key as key${i} } from './${name}';`;
    });
    writeFileSync(join(ui, 'index.ts'), exports.join('\n'));

    const plugin = uiSource(root);
    for (const name of files) {
      const id = join(ui, name);
      expect(await plugin.load(id, {}), name).toContain('key');
      expect(await plugin.load(id + '?copy', {})).toBeUndefined();
      expect(await plugin.load(id, { ssr: true })).toBeUndefined();
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
