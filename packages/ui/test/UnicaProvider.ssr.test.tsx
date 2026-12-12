// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import {
  Button,
  IconButton,
  Pagination,
  TreeView,
  UnicaProvider,
  defineGlyph,
  type ThemeConfig,
} from '../src/index.js';
import { getUnicaRootProps } from '../src/server.js';
import { IconSizeProbe } from './fixtures/icon-size-probe.js';

it('renders isolated requests with or without a provider when the DOM is absent', () => {
  expect(typeof window).toBe('undefined');
  expect(typeof document).toBe('undefined');

  const theme: ThemeConfig = { preset: 'soft-light', defaults: { Icon: { size: 'l' } } };
  const themed = renderToString(
    <UnicaProvider theme={theme}>
      <section data-theme={theme.preset}>
        <IconSizeProbe label="Themed" />
      </section>
    </UnicaProvider>,
  );
  expect(themed).toBe(
    '<section data-theme="soft-light"><button type="button" data-size="l" style="width:var(--size-l-icon)">Themed</button></section>',
  );

  const plain = renderToString(<IconSizeProbe label="Default" />);
  expect(plain).toBe(
    '<button type="button" data-size="inherit" style="width:1em">Default</button>',
  );

  const independent = renderToString(
    <UnicaProvider overrides={{ Icon: { size: 's' } }}>
      <IconSizeProbe label="Independent" />
    </UnicaProvider>,
  );
  expect(independent).toBe(
    '<button type="button" data-size="s" style="width:var(--size-s-icon)">Independent</button>',
  );

  const localized = renderToString(
    <UnicaProvider
      locale="fr-FR"
      messages={{
        pagination: { previousPage: 'Précédent', nextPage: 'Suivant' },
        treeView: { emptyTree: 'Aucun document' },
      }}
    >
      <Pagination aria-label="Pages" pageCount={4} defaultPage={2} />
      <TreeView label="Files" />
    </UnicaProvider>,
  );
  expect(localized).toContain('aria-label="Précédent"');
  expect(localized).toContain('aria-label="Suivant"');
  expect(localized).toContain('Aucun document');
});

it('uses one settings object for server root attributes and action sizes', () => {
  const Mark = defineGlyph((props) => <svg {...props} viewBox="0 0 16 16" />);
  const settings = {
    theme: {
      preset: 'frost-light',
      defaults: { Button: { size: 's' }, IconButton: { size: 'l' } },
    },
    scrollbars: 'auto-hide',
  } as const;
  expect(getUnicaRootProps()).toEqual({});

  const markup = renderToString(
    <main {...getUnicaRootProps(settings)}>
      <UnicaProvider {...settings}>
        <Button id="labeled-action">Edit</Button>
        <IconButton id="square-action" aria-label="Edit title" icon={Mark} />
      </UnicaProvider>
    </main>,
  );
  expect(markup).toContain('<main data-theme="frost-light" data-unica-scrollbars="auto-hide">');
  expect(markup).toMatch(/id="labeled-action"[^>]+data-unica-button-size="s"/);
  expect(markup).toMatch(/id="square-action"[^>]+data-unica-button-size="l"/);
});
