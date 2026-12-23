import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';
import { clientModuleGlob } from './client-modules.mjs';

const icons = '@phosphor-icons/react';

// Public subpaths such as /ssr and /dist/ssr can share a single optimizer input.
function iconEntry(specifier) {
  if (specifier === icons || specifier?.startsWith(icons + '/')) {
    return fileURLToPath(import.meta.resolve(specifier));
  }
}

// Pre-bundling both complete entries makes every new context load thousands
// of icons. Feed the optimizer named re-exports from the installed package.
// Keep the full entries when the import surface is open-ended.
export function iconDependencies(root) {
  const include = [icons, icons + '/ssr'];
  const names = new Map(include.map((key) => [iconEntry(key), new Set()]));
  const files = globSync(
    ['src', 'test/browser', '../../packages/ui/test/browser'].map(
      (dir) => dir + '/' + clientModuleGlob,
    ),
    { cwd: root, exclude: ['test/browser/suites/**', 'test/browser/**/*.test.mjs'] },
  );
  for (const file of files) {
    const source = readFileSync(resolve(root, file), 'utf8');
    if (!source.includes(icons)) {
      continue;
    }
    const { module, errors } = parseSync(file, source);
    if (
      errors.length ||
      module.dynamicImports.length ||
      module.staticExports.some(({ entries }) =>
        entries.some(({ moduleRequest }) => names.has(iconEntry(moduleRequest?.value))),
      )
    ) {
      return { include };
    }
    for (const { moduleRequest, entries } of module.staticImports) {
      const imports = names.get(iconEntry(moduleRequest.value));
      if (!imports) {
        continue;
      }
      for (const { importName, isType } of entries) {
        if (isType) {
          continue;
        }
        if (importName.kind !== 'Name' || !/^(?:\w+Icon|IconContext)$/u.test(importName.name)) {
          return { include };
        }
        imports.add(importName.name);
      }
    }
  }

  const entries = new Map();
  for (const [path, used] of names) {
    if (!used.size) {
      continue;
    }
    const original = path + '?all';
    entries.set(path, `export { ${[...used].join(', ')} } from ${JSON.stringify(original)};`);
    entries.set(original, readFileSync(path, 'utf8'));
  }
  return {
    include,
    rolldownOptions: {
      plugins: [{ name: 'unica-test-icons', load: (id) => entries.get(id) }],
    },
  };
}
