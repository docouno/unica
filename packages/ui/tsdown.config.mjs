import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Features } from 'lightningcss';
import { defineConfig } from 'tsdown';
import { createLightningCssOptions } from '../../css.config.mjs';

const CANONICAL_LAYER_ORDER = '@layer unica.base, unica.tokens, unica.components, unica.utilities;';

export default defineConfig({
  entry: ['src/index.ts', 'src/server.ts', 'src/dnd.ts', 'src/viz.ts', 'src/viz-server.ts'],
  format: ['esm'],
  dts: { isolatedDeclarations: true },
  clean: true,
  // Split runtime sources only. Grouping generated .d.ts modules here would link
  // the public declarations to a JavaScript chunk without a matching declaration.
  outputOptions: {
    // CSS for shared components (including Tooltip and Badge) is part of
    // styles.css even if the corresponding JS moves to a shared chunk.
    chunkFileNames: (chunk) => (chunk.name === 'style' ? 'style.mjs' : '[name]-[hash].mjs'),
    codeSplitting: {
      groups: [
        {
          name: 'style',
          test: (id) =>
            id.endsWith('.css') && !/[/\\](AllocationBar|CalendarHeatmap|Meter)[/\\]/.test(id),
          priority: 100,
        },
        { name: 'forms', test: /[/\\]src[/\\]core[/\\]forms[/\\][\w-]+\.tsx?$/ },
        { name: 'overlay', test: /[/\\]src[/\\]core[/\\]overlay[/\\][\w-]+\.ts$/ },
        {
          name: 'app-shell-hooks',
          test: /[/\\]src[/\\]components[/\\]AppShell[/\\]use[\w-]+\.ts$/,
        },
        {
          name: 'page-compositions',
          test: /[/\\]src[/\\]components[/\\](?:AuthCardShell|Board|NavTile|PageHeader|SectionLayout|SettingsSection)[/\\][\w-]+\.tsx?$/,
        },
        {
          name: 'editor-navigation',
          test: /[/\\]src[/\\](?:internal[/\\]editor[/\\]anchor|components[/\\]SuggestionMenu[/\\]navigation)\.ts$/,
        },
        {
          name: 'date-pickers',
          test: /[/\\]src[/\\]components[/\\](?:Calendar|DatePicker|DateRangePicker)[/\\][\w-]+\.tsx?$/,
        },
      ],
    },
  },
  css: {
    splitting: true,
    lightningcss: createLightningCssOptions(Features),
  },
  hooks: {
    async 'build:done'({ chunks }) {
      for (const file of ['style.css', 'viz.css']) {
        const path = resolve(import.meta.dirname, 'dist', file);
        await writeFile(path, withLayers(await readFile(path, 'utf8')));
      }
      // Public exports alone cannot detect an accidental transitive import.
      const graph = new Map(
        chunks.filter((chunk) => chunk.type === 'chunk').map((chunk) => [chunk.fileName, chunk]),
      );
      const visited = new Set();
      function checkRoot(file) {
        const chunk = graph.get(file);
        if (!chunk || visited.has(file)) {
          return;
        }
        visited.add(file);
        if (
          chunk.moduleIds.some((id) =>
            /[/\\]src[/\\](?:components[/\\](?:AllocationBar|CalendarHeatmap|Meter)[/\\]|(?:internal[/\\])?(?:viz|useVizButtons)\.ts$)/.test(
              id,
            ),
          )
        ) {
          throw new Error('Visualization dependency in root entry: ' + file);
        }
        for (const dependency of [...chunk.imports, ...chunk.dynamicImports]) {
          checkRoot(dependency);
        }
      }
      if (!graph.has('index.mjs')) {
        throw new Error('Missing root entry');
      }
      checkRoot('index.mjs');
    },
  },
  copy: ['src/styles.d.ts'],
  deps: {
    neverBundle: [/^[^./]/],
  },
});

// A partial layer statement hoisted by downstream bundlers can invert the
// cascade. Declare the complete layer order once at the start of each file.
function withLayers(css) {
  return (
    CANONICAL_LAYER_ORDER + '\n\n' + css.replace(/^@layer\s+unica\.[^;{]+;\s*$/gm, '').trimStart()
  );
}
