import { Features } from 'lightningcss';
import { defineConfig } from 'tsdown';
import { createLightningCssOptions } from '../../css.config.mjs';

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
  copy: ['src/styles.d.ts'],
  deps: {
    neverBundle: [/^[^./]/],
  },
});
