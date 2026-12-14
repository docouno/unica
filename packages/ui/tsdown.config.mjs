import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Features } from 'lightningcss';
import { defineConfig } from 'tsdown';
import { createLightningCssOptions } from '../../css.config.mjs';

const CANONICAL_LAYER_ORDER = '@layer unica.base, unica.tokens, unica.components, unica.utilities;';

export default defineConfig({
  entry: ['src/index.ts', 'src/server.ts'],
  format: ['esm'],
  dts: { isolatedDeclarations: true },
  clean: true,
  // Split runtime sources only. Grouping generated .d.ts modules here would link
  // the public declarations to a JavaScript chunk without a matching declaration.
  outputOptions: {
    codeSplitting: {
      groups: [
        { name: 'forms', test: /[/\\]src[/\\]core[/\\]forms[/\\][\w-]+\.tsx?$/ },
        { name: 'overlay', test: /[/\\]src[/\\]core[/\\]overlay[/\\][\w-]+\.ts$/ },
        {
          name: 'app-shell-hooks',
          test: /[/\\]src[/\\]components[/\\]AppShell[/\\]use[\w-]+\.ts$/,
        },
        {
          name: 'page-compositions',
          test: /[/\\]src[/\\]components[/\\](?:AuthCardShell|NavTile|PageHeader|SectionLayout|SettingsSection)[/\\][\w-]+\.tsx?$/,
        },
        {
          name: 'editor-controls',
          includeDependenciesRecursively: false,
          test: /[/\\]src[/\\](?:components[/\\](?:FloatingToolbar|SuggestionMenu)|internal[/\\]editor)[/\\][\w-]+\.tsx?$/,
        },
        {
          name: 'date-pickers',
          test: /[/\\]src[/\\]components[/\\](?:Calendar|DatePicker|DateRangePicker)[/\\][\w-]+\.tsx?$/,
        },
      ],
    },
  },
  css: {
    splitting: false,
    fileName: 'style.css',
    lightningcss: createLightningCssOptions(Features),
  },
  async onSuccess() {
    // LightningCSS drops already-emitted layers from the leading @layer order statement and
    // leaves a mid-file `@layer unica.components;` which downstream Vite 8 CSS bundling hoists
    // above `@layer unica.base`, inverting component vs base cascade priority. Emit the full
    // canonical order once at byte 0 and strip partial mid-file layer statements.
    const distCssPath = resolve(import.meta.dirname, 'dist/style.css');
    const raw = await readFile(distCssPath, 'utf8');
    const stripped = raw.replace(/^@layer\s+unica\.[^;{]+;\s*$/gm, '').trimStart();
    await writeFile(distCssPath, `${CANONICAL_LAYER_ORDER}\n\n${stripped}`, 'utf8');
  },
  copy: ['src/styles.d.ts'],
  deps: {
    neverBundle: [/^[^./]/],
  },
});
