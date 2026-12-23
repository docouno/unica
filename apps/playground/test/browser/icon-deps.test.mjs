// @vitest-environment node
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { iconDependencies } from './icon-deps.mjs';

const pkg = '@phosphor-icons/react';
const client = fileURLToPath(import.meta.resolve(pkg));

function options(code, file = 'src/view.tsx') {
  const temp = mkdtempSync(join(tmpdir(), 'icon-test-'));
  try {
    const root = join(temp, 'apps', 'playground');
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, code);
    return iconDependencies(root);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

it('keeps named imports from different icon entries separate, including aliases', () => {
  const result = options(`
    import { IconContext, ArrowRightIcon as Arrow, type IconWeight } from '@phosphor-icons/react';
    import { CopyIcon } from '@phosphor-icons/react/ssr';
    const sample = "import { OtherIcon } from '@phosphor-icons/react'";
  `);
  const [plugin] = result.rolldownOptions.plugins;
  expect(plugin.load(client)).toContain('export { IconContext, ArrowRightIcon }');
  expect(plugin.load(fileURLToPath(import.meta.resolve(pkg + '/ssr')))).toContain(
    'export { CopyIcon }',
  );
  expect(plugin.load('/unrelated')).toBeUndefined();
});

it('combines named imports that resolve to the same SSR entry', () => {
  const result = options(`
    import { CopyIcon } from '@phosphor-icons/react/ssr';
    import { AcornIcon } from '@phosphor-icons/react/dist/ssr';
    import { PencilIcon } from '@phosphor-icons/react/dist/ssr/index';
  `);
  const [plugin] = result.rolldownOptions.plugins;
  expect(plugin.load(fileURLToPath(import.meta.resolve(pkg + '/ssr')))).toContain(
    'export { CopyIcon, AcornIcon, PencilIcon }',
  );
});

it.each(['js', 'jsx', 'mjs', 'ts', 'tsx', 'mts'])(
  'includes shared browser modules outside the fixture directory (.%s)',
  (extension) => {
    const file = 'test/browser/button-glyph.' + extension;
    const result = options("import { AcornIcon } from '@phosphor-icons/react'", file);
    expect(result.rolldownOptions.plugins[0].load(client)).toContain('export { AcornIcon }');
    expect(options("import * as Icons from '@phosphor-icons/react'", file)).toEqual({
      include: [pkg, pkg + '/ssr'],
    });
  },
);

it.each([
  "import * as Icons from '@phosphor-icons/react'",
  "const icons = await import('@phosphor-icons/react')",
  "export * from '@phosphor-icons/react'",
  "import { SSR } from '@phosphor-icons/react'",
  "import * as Icons from '@phosphor-icons/react/dist/ssr'",
  "export { AcornIcon } from '@phosphor-icons/react/dist/ssr/index'",
])('keeps the original package entries for %s', (source) => {
  expect(options(source)).toEqual({ include: [pkg, pkg + '/ssr'] });
});
