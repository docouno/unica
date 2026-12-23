import { dirname, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import { isClientModule } from './client-modules.mjs';

// Compile only the static JS graph reachable from the main UI entry. Keep a
// facade for every source module so private fixture imports share its state.
// CSS, query copies, the separate visualization entry and SSR stay on Vite.
export function uiSource(root) {
  const ui = resolve(root, '../../packages/ui/src');
  const entry = resolve(ui, 'index.ts');
  const modules = new Map();
  const chunks = new Map();
  const prefix = '\0unica-test-ui:';
  let pending;

  async function compile() {
    const result = await build({
      root,
      configFile: false,
      mode: 'development',
      logLevel: 'error',
      define: { 'process.env.NODE_ENV': '"development"' },
      oxc: { jsx: { development: true } },
      plugins: [
        react(),
        {
          name: 'unica-test-facades',
          enforce: 'pre',
          resolveId(source, importer) {
            if (importer && source.endsWith('.css')) {
              return { id: `/@fs${resolve(dirname(importer), source)}`, external: 'absolute' };
            }
          },
          moduleParsed({ id }) {
            if (id.startsWith(ui + '/') && id !== entry && isClientModule(id)) {
              this.emitFile({ type: 'chunk', id, preserveSignature: 'strict' });
            }
          },
        },
      ],
      build: {
        lib: { entry, formats: ['es'] },
        minify: false,
        target: 'esnext',
        write: false,
        rolldownOptions: {
          external: [/^react(?:-dom)?(?:\/|$)/u],
          output: {
            strictExecutionOrder: true,
            codeSplitting: { groups: [{ name: 'ui', test: /\/packages\/ui\/src\//u }] },
          },
        },
      },
    });
    for (const { output } of [result].flat()) {
      for (const chunk of output) {
        if (chunk.type === 'chunk') {
          chunks.set('./' + chunk.fileName, chunk.code);
          if (chunk.facadeModuleId) {
            modules.set(chunk.facadeModuleId, chunk.code);
          }
        }
      }
    }
  }

  return {
    name: 'unica-test-ui',
    enforce: 'pre',
    resolveId(source, importer, options) {
      if (
        !options.ssr &&
        chunks.has(source) &&
        (modules.has(importer) || importer?.startsWith(prefix))
      ) {
        return prefix + source;
      }
    },
    async load(id, options) {
      if (options.ssr) {
        return;
      }
      if (id.startsWith(prefix)) {
        // There is no source file for this virtual chunk. Avoid synthesizing
        // an inline identity map of the entire bundle on every navigation.
        return { code: chunks.get(id.slice(prefix.length)), map: { mappings: '' } };
      }
      if (id.startsWith(ui + '/') && isClientModule(id)) {
        pending ??= compile();
        await pending;
        return modules.get(id);
      }
    },
  };
}
