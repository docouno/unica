import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { devkitWorkspaceSource } from '@docouno/env/vite';
import react from '@vitejs/plugin-react';
import { chromium } from 'playwright-core';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { build, createServer } from 'vite';
import { bounded } from './scenario.mjs';
import { uiSource } from './ui-source.mjs';

function hoverPreviewCopy(root) {
  const id = '\0unica-hover-preview-copy';
  let bundle;
  async function compile() {
    // Rebuild the dependency graph to duplicate its module state while sharing React peers.
    const result = await build({
      configFile: false,
      logLevel: 'error',
      root,
      plugins: [react()],
      build: {
        lib: {
          entry: resolve(root, '../../packages/ui/test/browser/hover-preview-copy.ts'),
          formats: ['es'],
          fileName: 'hover-preview-copy',
        },
        minify: false,
        write: false,
        rolldownOptions: { external: [/^react(?:-dom)?(?:\/|$)/] },
      },
    });
    const output = Array.isArray(result)
      ? result.flatMap((bundle) => bundle.output)
      : result.output;
    const entry = output.find((chunk) => chunk.type === 'chunk' && chunk.isEntry);
    assert.ok(entry && entry.dynamicImports.length === 0);
    return entry.code;
  }
  return {
    name: 'unica-browser-hover-preview-copy',
    enforce: 'pre',
    resolveId(source) {
      return source.endsWith('/hover-preview-copy.js') ? id : undefined;
    },
    load(resolved) {
      if (resolved === id) {
        bundle ??= compile();
        return bundle;
      }
      return undefined;
    },
  };
}

async function launchChromium() {
  try {
    return await chromium.launchServer({
      host: '127.0.0.1',
      headless: true,
      chromiumSandbox: false,
      ignoreDefaultArgs: ['--hide-scrollbars'],
    });
  } catch (error) {
    throw new Error('Chromium launch failed. Run make visual-setup.', { cause: error });
  }
}

export async function withBrowser(run) {
  const cacheDir = await mkdtemp(join(tmpdir(), 'unica-browser-'));
  let browser;
  let server;
  try {
    browser = await launchChromium();
    const root = resolve(import.meta.dirname, '../..');
    server = await createServer({
      configFile: false,
      root,
      cacheDir,
      logLevel: 'error',
      plugins: [uiSource(root), hoverPreviewCopy(root), devkitWorkspaceSource(), react()],
      resolve: { dedupe: ['react', 'react-dom'] },
      optimizeDeps: {
        entries: ['test/browser/index.html'],
        // Bundle icon entry points before a fixture reaches the navigation timeout.
        include: ['@phosphor-icons/react', '@phosphor-icons/react/ssr'],
      },
      server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
    });
    await server.listen();
    const http = server.httpServer;
    const address = http?.address();
    assert.ok(address && typeof address === 'object', 'Vite needs a loopback TCP address');
    const origin = `http://127.0.0.1:${address.port}`;

    const serverFixtures = new Set(
      globSync('fixtures/*.tsx', { cwd: import.meta.dirname }).map((file) =>
        file.slice('fixtures/'.length, -'.tsx'.length),
      ),
    );

    async function renderFixture(fixture) {
      assert.ok(serverFixtures.has(fixture), `Unknown server fixture: ${fixture}`);
      const ssrErrors = [];
      const originalError = console.error;
      console.error = (...args) => {
        ssrErrors.push(args.map(String).join(' '));
      };
      try {
        const { default: Fixture } = await server.ssrLoadModule(
          `/test/browser/fixtures/${fixture}.tsx`,
        );
        assert.equal(typeof Fixture, 'function', `Unknown server fixture: ${fixture}`);
        const html = renderToString(createElement(Fixture));
        assert.deepEqual(ssrErrors, [], `Node SSR console.error in ${fixture}`);
        return html;
      } finally {
        console.error = originalError;
      }
    }

    const unavailable = new AbortController();
    const lostBrowser = () => unavailable.abort(new Error('Chromium exited unexpectedly'));
    const lostServer = () => unavailable.abort(new Error('Vite stopped serving requests'));
    browser.once('close', lostBrowser);
    http.once('close', lostServer);
    try {
      await run({
        endpoint: browser.wsEndpoint(),
        origin,
        renderFixture,
        signal: unavailable.signal,
      });
      unavailable.signal.throwIfAborted();
    } finally {
      browser.off('close', lostBrowser);
      http.off('close', lostServer);
    }
  } finally {
    try {
      await bounded(browser?.close(), 5000, 'Chromium did not close');
    } finally {
      try {
        await bounded(server?.close(), 5000, 'Vite did not close');
      } finally {
        await rm(cacheDir, { recursive: true, force: true });
      }
    }
  }
}
